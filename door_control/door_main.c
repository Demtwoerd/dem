/* 智能门禁系统 - 精简版 (Hi3861V100 + NFC + SG90舵机)
 * 功能：按键开门 / NFC刷卡开门 / 自动关锁 / LED状态指示
 */
#include <stdio.h>
#include <string.h>
#include <unistd.h>
#include "ohos_init.h"
#include "cmsis_os2.h"
#include "iot_gpio.h"
#include "iot_gpio_ex.h"
#include "iot_pwm.h"
#include "iot_errno.h"
#include "hi_io.h"
#include "door_nfc.h"

/* ========== 引脚配置 ========== */
#define SERVO_PWM_PORT      0       /* PWM0 -> GPIO9  舵机 */
#define BEEP_PWM_PORT       1       /* PWM1 -> GPIO10 蜂鸣器 */
#define BUTTON_PIN          5       /* GPIO5 按键 */
#define LED_PIN             11      /* GPIO11 LED */

/* ========== 舵机参数 (SG90, 50Hz) ========== */
#define PWM_FREQ            50
#define PWM_DUTY_LOCK       3       /* 0度 ≈ 2.5% */
#define PWM_DUTY_UNLOCK     8       /* 90度 ≈ 7.5% */

/* ========== 蜂鸣器参数 ========== */
#define BEEP_FREQ           2700    /* 无源蜂鸣器频率 2.7kHz */
#define BEEP_DUTY           50      /* 50% 占空比 */

/* ========== 时间参数 ========== */
#define AUTO_LOCK_S         5       /* 自动关锁延时(秒) */
#define DEBOUNCE_MS         50      /* 按键消抖 */
#define REPEAT_MS           1000    /* 防重复触发 */
#define SERVO_MOVE_MS       800     /* 舵机到位时间 */

/* ========== 门状态 ========== */
typedef enum {
    STATUS_LOCKED = 0,
    STATUS_OPENING,
    STATUS_UNLOCKED
} DoorStatus;

/* ========== 全局变量 ========== */
static volatile int g_button_event = 0;     /* 按键事件标志 */
static uint32_t g_last_btn_tick = 0;        /* 上次按键时间 */
static DoorStatus g_status = STATUS_LOCKED; /* 当前状态 */
static uint32_t g_unlock_tick = 0;          /* 开锁时间戳 */
static uint32_t g_open_tick = 0;            /* 开始开锁时间戳 */

/* ========== 舵机控制 ========== */
static void servo_lock(void)
{
    IoTPwmStart(SERVO_PWM_PORT, PWM_DUTY_LOCK, PWM_FREQ);
    osDelay(SERVO_MOVE_MS);
    IoTPwmStop(SERVO_PWM_PORT);
}

static void servo_unlock(void)
{
    IoTPwmStart(SERVO_PWM_PORT, PWM_DUTY_UNLOCK, PWM_FREQ);
    osDelay(SERVO_MOVE_MS);
    IoTPwmStop(SERVO_PWM_PORT);
}

/* ========== LED 控制 ========== */
static void led_set(int on)
{
    IoTGpioSetOutputVal(LED_PIN, on ? IOT_GPIO_VALUE1 : IOT_GPIO_VALUE0);
}

/* ========== 蜂鸣器控制 ========== */
static void beep(uint32_t freq, uint32_t ms)
{
    IoTPwmStart(BEEP_PWM_PORT, BEEP_DUTY, freq);
    osDelay(ms);
    IoTPwmStop(BEEP_PWM_PORT);
}

/* ========== 按键中断 ========== */
static void button_isr(char *arg)
{
    (void)arg;
    uint32_t now = osKernelGetTickCount();
    if ((now - g_last_btn_tick) > DEBOUNCE_MS) {
        g_button_event = 1;
        g_last_btn_tick = now;
    }
}

/* ========== 硬件初始化 ========== */
static int hw_init(void)
{
    unsigned int ret;

    /* LED -> GPIO11 输出 */
    IoTGpioInit(LED_PIN);
    hi_io_set_func(LED_PIN, HI_IO_FUNC_GPIO_11_GPIO);
    IoTGpioSetDir(LED_PIN, IOT_GPIO_DIR_OUT);
    led_set(0);

    /* 按键 -> GPIO5 输入，上拉，下降沿中断 */
    IoTGpioInit(BUTTON_PIN);
    hi_io_set_func(BUTTON_PIN, HI_IO_FUNC_GPIO_5_GPIO);
    IoTGpioSetDir(BUTTON_PIN, IOT_GPIO_DIR_IN);
    hi_io_set_pull(BUTTON_PIN, HI_IO_PULL_UP);
    IoTGpioRegisterIsrFunc(BUTTON_PIN, IOT_INT_TYPE_EDGE,
                           IOT_GPIO_EDGE_FALL_LEVEL_LOW, button_isr, NULL);

    /* 舵机 -> GPIO9 PWM0 */
    IoTGpioInit(9);
    hi_io_set_func(9, HI_IO_FUNC_GPIO_9_PWM0_OUT);
    IoTGpioSetDir(9, IOT_GPIO_DIR_OUT);
    IoTPwmInit(SERVO_PWM_PORT);

    /* 蜂鸣器 -> GPIO10 PWM1 */
    IoTGpioInit(10);
    hi_io_set_func(10, HI_IO_FUNC_GPIO_10_PWM1_OUT);
    IoTGpioSetDir(10, IOT_GPIO_DIR_OUT);
    IoTPwmInit(BEEP_PWM_PORT);

    /* 上电默认关锁 */
    servo_lock();

    /* NFC 初始化 */
    nfc_init();

    printf("[door] hw init ok, status=LOCKED\r\n");
    return 0;
}

/* ========== 执行开门 ========== */
static void do_open(const char *source)
{
    uint32_t now = osKernelGetTickCount();

    /* 防重复 */
    if ((now - g_unlock_tick) < REPEAT_MS) {
        return;
    }

    if (g_status == STATUS_OPENING) {
        return;
    }

    if (g_status == STATUS_UNLOCKED) {
        /* 已在开锁状态，刷新定时器 */
        g_unlock_tick = now;
        printf("[door] refresh unlock timer (%s)\r\n", source);
        return;
    }

    /* 进入开锁流程 */
    g_status = STATUS_OPENING;
    g_open_tick = now;
    printf("[door] opening... (%s)\r\n", source);

    servo_unlock();
    beep(BEEP_FREQ, 200);   /* 开锁提示：滴一声 */

    g_status = STATUS_UNLOCKED;
    g_unlock_tick = osKernelGetTickCount();
    printf("[door] unlocked, auto-lock in %ds\r\n", AUTO_LOCK_S);
}

/* ========== 执行关锁 ========== */
static void do_lock(void)
{
    if (g_status == STATUS_LOCKED) {
        return;
    }
    printf("[door] locking...\r\n");
    servo_lock();
    beep(BEEP_FREQ, 100);
    osDelay(100);
    beep(BEEP_FREQ, 100);   /* 关锁提示：滴-滴两声 */
    g_status = STATUS_LOCKED;
    printf("[door] locked\r\n");
}

/* ========== 主任务 ========== */
static void *door_task(const char *arg)
{
    (void)arg;

    if (hw_init() != 0) {
        printf("[door] init failed!\r\n");
        return NULL;
    }

    while (1) {
        uint32_t now = osKernelGetTickCount();

        /* 1. 检测按键 */
        if (g_button_event) {
            g_button_event = 0;
            do_open("BUTTON");
        }

        /* 2. 检测 NFC 刷卡 */
        if (nfc_detect_card()) {
            do_open("NFC");
        }

        /* 3. 状态机处理 */
        switch (g_status) {
            case STATUS_LOCKED:
                led_set(0); /* LED灭 */
                break;

            case STATUS_UNLOCKED:
                led_set(1); /* LED常亮 */
                /* 检查自动关锁 */
                if ((now - g_unlock_tick) >= (AUTO_LOCK_S * 1000)) {
                    do_lock();
                }
                break;

            default:
                break;
        }

        osDelay(50); /* 20Hz 刷新 */
    }
    return NULL;
}

static void start_door_task(void)
{
    osThreadAttr_t attr = {0};
    attr.name = "door_task";
    attr.stack_size = 4096;
    attr.priority = osPriorityNormal;
    if (osThreadNew((osThreadFunc_t)door_task, NULL, &attr) == NULL) {
        printf("[door] create task failed!\r\n");
    }
}

APP_FEATURE_INIT(start_door_task);
