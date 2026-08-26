/**
 * @file smart_light.c
 * @brief Smart Sensor Light - PIR + Light Sensor controlled RGB LED with MQTT
 *
 * Hardware: XF-H3L22 / HiSpark_WiFi_IoT_DCL_VER.A
 * - PIR sensor    → ADC3 / GPIO7
 * - Light sensor  → ADC4 / GPIO9 (GL5537)
 * - RGB LED Red   → PWM1 / GPIO10
 * - RGB LED Green → PWM2 / GPIO11
 * - RGB LED Blue  → PWM3 / GPIO12
 *
 * Logic:
 * - Light ON  when: dark (>1800) AND human detected (>1800)
 * - Light OFF after: delay seconds when no human or bright
 * - Delay resets immediately when human re-detected
 * - MQTT: publish status, subscribe remote commands
 */

#include <stdio.h>
#include <string.h>
#include "ohos_init.h"
#include "cmsis_os2.h"
#include "hi_adc.h"
#include "hi_pwm.h"
#include "hi_io.h"
#include "hi_gpio.h"
#include "wifi_connect.h"
#include "mqtt_connect.h"

/* ======================== Hardware Config ======================== */
#define PIR_ADC_CHANNEL         HI_ADC_CHANNEL_3    /* PIR → ADC3/GPIO7 */
#define LIGHT_ADC_CHANNEL       HI_ADC_CHANNEL_4    /* GL5537 → ADC4/GPIO9 */

#define RGB_RED_PWM_PORT        HI_PWM_PORT_PWM1    /* Red → PWM1/GPIO10 */
#define RGB_GREEN_PWM_PORT      HI_PWM_PORT_PWM2    /* Green → PWM2/GPIO11 */
#define RGB_BLUE_PWM_PORT       HI_PWM_PORT_PWM3    /* Blue → PWM3/GPIO12 */

#define PWM_FREQ                1000                /* Fixed PWM frequency */

/* GPIO for PWM pin multiplexing */
#define RED_GPIO_PIN            HI_IO_NAME_GPIO_10
#define GREEN_GPIO_PIN          HI_IO_NAME_GPIO_11
#define BLUE_GPIO_PIN           HI_IO_NAME_GPIO_12

/*
 * NOTE: The RGB LED on HiSpark_WiFi_IoT_DCL_VER.A is driven by NPN transistors.
 * PWM HIGH level -> transistor ON -> LED lights up.
 * Therefore duty is direct: larger duty = brighter.
 */

/* ======================== Logic Config ======================== */
#define ADC_TRIGGER_THRESHOLD   1800                /* ADC value > 1800 = valid trigger */
#define SAMPLE_INTERVAL_MS      100                 /* Loop sample period: 100ms */
#define DEFAULT_DELAY_SEC       10                  /* Default turn-off delay: 10s */

/* ======================== MQTT Config ======================== */
#define MQTT_BROKER             "10.42.76.240"
#define MQTT_PORT               1883
#define MQTT_USERNAME           "lgd"
#define MQTT_PASSWORD           "123456"
#define MQTT_STATUS_TOPIC       "class/iot26/checkin"
#define MQTT_CMD_TOPIC          "class/iot26/cmd"

/* ======================== Global Config ======================== */
static volatile int g_rgb_duty[3] = {1000, 1000, 1000}; /* R/G/B duty: 0~1000 */
static volatile int g_delay_sec = DEFAULT_DELAY_SEC;    /* Turn-off delay: seconds */

/* ======================== Runtime State ======================== */
static volatile int g_light_on = 0;          /* 1=light on, 0=light off */
static volatile int g_pir_state = 0;         /* 1=human detected, 0=none */
static volatile int g_dark_state = 0;        /* 1=dark, 0=bright */
static int g_timer_ms = 0;                   /* No-human timer: milliseconds */

/* ======================== ADC Driver Wrapper ======================== */
static int AdcReadChannel(hi_adc_channel_index channel, hi_u16 *out_val)
{
    hi_u16 data = 0;
    hi_u32 ret;

    ret = hi_adc_read(channel, &data,
                      HI_ADC_EQU_MODEL_1,
                      HI_ADC_CUR_BAIS_DEFAULT, 0);
    if (ret != HI_ERR_SUCCESS) {
        printf("[ADC] Read channel %d failed: %d\n", (int)channel, (int)ret);
        return -1;
    }
    *out_val = data;
    return 0;
}

/* ======================== PWM Driver Wrapper ======================== */
static void RGBLedInit(void)
{
    hi_io_set_func(RED_GPIO_PIN,   HI_IO_FUNC_GPIO_10_PWM1_OUT);
    hi_io_set_func(GREEN_GPIO_PIN, HI_IO_FUNC_GPIO_11_PWM2_OUT);
    hi_io_set_func(BLUE_GPIO_PIN,  HI_IO_FUNC_GPIO_12_PWM3_OUT);

    hi_pwm_init(RGB_RED_PWM_PORT);
    hi_pwm_init(RGB_GREEN_PWM_PORT);
    hi_pwm_init(RGB_BLUE_PWM_PORT);

    hi_pwm_set_clock(PWM_CLK_160M);

    printf("[PWM] RGB LED initialized (R:PWM1/GPIO10, G:PWM2/GPIO11, B:PWM3/GPIO12)\n");
}

static void RGBLedSetColor(int r_duty, int g_duty, int b_duty)
{
    if (r_duty < 0) r_duty = 0; else if (r_duty > 1000) r_duty = 1000;
    if (g_duty < 0) g_duty = 0; else if (g_duty > 1000) g_duty = 1000;
    if (b_duty < 0) b_duty = 0; else if (b_duty > 1000) b_duty = 1000;

    int r_real = r_duty;
    int g_real = g_duty;
    int b_real = b_duty;

    if (r_real < 1) r_real = 1;
    if (g_real < 1) g_real = 1;
    if (b_real < 1) b_real = 1;

    hi_pwm_start(RGB_RED_PWM_PORT,   (hi_u16)r_real, PWM_FREQ);
    hi_pwm_start(RGB_GREEN_PWM_PORT, (hi_u16)g_real, PWM_FREQ);
    hi_pwm_start(RGB_BLUE_PWM_PORT,  (hi_u16)b_real, PWM_FREQ);
}

static void RGBLedOff(void)
{
    hi_pwm_start(RGB_RED_PWM_PORT,   1, PWM_FREQ);
    hi_pwm_start(RGB_GREEN_PWM_PORT, 1, PWM_FREQ);
    hi_pwm_start(RGB_BLUE_PWM_PORT,  1, PWM_FREQ);
}

static void RGBLedOn(void)
{
    RGBLedSetColor(g_rgb_duty[0], g_rgb_duty[1], g_rgb_duty[2]);
}

/* ======================== Light ON / OFF ======================== */
static void TurnOnLight(void)
{
    if (!g_light_on) {
        g_light_on = 1;
        RGBLedOn();
        printf("[LIGHT] ON  (duty R:%d G:%d B:%d)\n",
               g_rgb_duty[0], g_rgb_duty[1], g_rgb_duty[2]);
    }
}

static void TurnOffLight(void)
{
    if (g_light_on) {
        g_light_on = 0;
        RGBLedOff();
        printf("[LIGHT] OFF\n");
    }
}

/* ======================== Remote Control Interfaces ======================== */
void SmartLight_SetRGB(int r, int g, int b)
{
    g_rgb_duty[0] = r;
    g_rgb_duty[1] = g;
    g_rgb_duty[2] = b;
    if (g_light_on) {
        RGBLedOn();
    }
}

void SmartLight_SetDelay(int sec)
{
    if (sec < 1) sec = 1;
    if (sec > 300) sec = 300;
    g_delay_sec = sec;
}

void SmartLight_GetStatus(int *is_on, int *r, int *g, int *b, int *delay_sec)
{
    if (is_on) *is_on = g_light_on;
    if (r) *r = g_rgb_duty[0];
    if (g) *g = g_rgb_duty[1];
    if (b) *b = g_rgb_duty[2];
    if (delay_sec) *delay_sec = g_delay_sec;
}

/* ======================== MQTT Sensor Callback ======================== */
static int LightStatusReadCallback(char *buf, int buf_len)
{
    return snprintf(buf, buf_len,
                    "{\"pir\":\"%s\",\"light\":\"%s\",\"state\":\"%s\","
                    "\"r\":%d,\"g\":%d,\"b\":%d,\"delay\":%d}",
                    g_pir_state ? "YES" : "NO",
                    g_dark_state ? "DARK" : "BRIGHT",
                    g_light_on ? "ON" : "OFF",
                    g_rgb_duty[0], g_rgb_duty[1], g_rgb_duty[2],
                    g_delay_sec);
}

/* ======================== MQTT Command Handlers ======================== */
static void CmdSetRGB(const char *value)
{
    int r = 0, g = 0, b = 0;
    if (sscanf(value, "%d,%d,%d", &r, &g, &b) == 3) {
        SmartLight_SetRGB(r, g, b);
        printf("[CMD] SetRGB: R=%d G=%d B=%d\n", r, g, b);
    } else {
        printf("[CMD] SetRGB: invalid value '%s'\n", value);
    }
}

static void CmdSetDelay(const char *value)
{
    int sec = 0;
    if (sscanf(value, "%d", &sec) == 1) {
        SmartLight_SetDelay(sec);
        printf("[CMD] SetDelay: %ds\n", sec);
    } else {
        printf("[CMD] SetDelay: invalid value '%s'\n", value);
    }
}

/* ======================== MQTT Task ======================== */
static void SmartLightMqttTask(void *arg)
{
    (void)arg;

    printf("[MQTT] Starting MQTT task...\n");

    /* Step 1: WiFi connect */
    if (WifiConnect() != 0) {
        printf("[MQTT] WiFi connect failed! Stop.\n");
        return;
    }

    /* Step 2: Register sensor (publish status every 5s) */
    MQTT_RegisterSensor(MQTT_STATUS_TOPIC, 5000, LightStatusReadCallback, 0);

    /* Step 3: Register commands */
    MQTT_RegisterCmd("setrgb",   CmdSetRGB);
    MQTT_RegisterCmd("setdelay", CmdSetDelay);

    /* Step 4: Set MQTT config */
    MQTT_SetConfig(MQTT_BROKER, MQTT_PORT,
                   "smart-light-hi3861",
                   MQTT_USERNAME, MQTT_PASSWORD,
                   MQTT_CMD_TOPIC);

    /* Step 5: Start MQTT (blocking) */
    printf("[MQTT] Connecting to %s:%d as %s...\n", MQTT_BROKER, MQTT_PORT, MQTT_USERNAME);
    MQTT_Start();
}

/* ======================== Control Task ======================== */
static void SmartLightControlTask(void *arg)
{
    (void)arg;
    hi_u16 pir_val = 0;
    hi_u16 light_val = 0;
    int human_detected = 0;
    int is_dark = 0;
    int delay_ms = g_delay_sec * 1000;

    printf("\n========================================\n");
    printf("  Smart Sensor Light System\n");
    printf("  PIR:ADC3/GPIO7  Light:ADC4/GPIO9\n");
    printf("  RGB: PWM1/GPIO10 PWM2/GPIO11 PWM3/GPIO12\n");
    printf("  Threshold: >%d  Delay: %ds\n",
           ADC_TRIGGER_THRESHOLD, g_delay_sec);
    printf("========================================\n\n");

    /* Initialize hardware */
    RGBLedInit();

    /* Power-on self-test: light up RGB for 2 seconds */
    printf("[TEST] Power-on self-test: RGB ON for 2 seconds...\n");
    RGBLedOn();
    osDelay(2000);
    RGBLedOff();
    printf("[TEST] Self-test done.\n");

    TurnOffLight();

    while (1) {
        /* ---- Step 1: Read sensors ---- */
        if (AdcReadChannel(PIR_ADC_CHANNEL, &pir_val) == 0 &&
            AdcReadChannel(LIGHT_ADC_CHANNEL, &light_val) == 0) {

            human_detected = (pir_val > ADC_TRIGGER_THRESHOLD) ? 1 : 0;
            is_dark = (light_val > ADC_TRIGGER_THRESHOLD) ? 1 : 0;

            /* Update global states for MQTT */
            g_pir_state = human_detected;
            g_dark_state = is_dark;

            /* ---- Step 2: Decision logic ---- */
            if (is_dark && human_detected) {
                TurnOnLight();
                g_timer_ms = 0;
            } else {
                g_timer_ms += SAMPLE_INTERVAL_MS;
                delay_ms = g_delay_sec * 1000;
                if (g_timer_ms >= delay_ms) {
                    TurnOffLight();
                    g_timer_ms = 0;
                }
            }

            /* Debug print every 1 second (10 loops) */
            static int loop_cnt = 0;
            if (++loop_cnt >= 10) {
                loop_cnt = 0;
                printf("[SENSOR] PIR:%4d (%s)  Light:%4d (%s)  State:%s  Timer:%d/%dms\n",
                       pir_val, human_detected ? "YES" : "no ",
                       light_val, is_dark ? "DARK" : "BRIGHT",
                       g_light_on ? "ON " : "OFF",
                       g_timer_ms, delay_ms);
            }
        }

        /* ---- Step 3: Sleep until next sample ---- */
        osDelay(SAMPLE_INTERVAL_MS);
    }
}

/* ======================== System Entry ======================== */
static void SmartLightEntry(void)
{
    osThreadAttr_t attr = {0};

    /* Control task: sensor reading + LED control */
    attr.name = "SmartLightCtrl";
    attr.stack_size = 4096;
    attr.priority = osPriorityNormal;
    if (osThreadNew((osThreadFunc_t)SmartLightControlTask, NULL, &attr) == NULL) {
        printf("[SmartLight] Failed to create control task!\n");
    }

    /* MQTT task: WiFi + MQTT publish/subscribe */
    attr.name = "SmartLightMqtt";
    attr.stack_size = 8192;
    attr.priority = osPriorityNormal;
    if (osThreadNew((osThreadFunc_t)SmartLightMqttTask, NULL, &attr) == NULL) {
        printf("[SmartLight] Failed to create MQTT task!\n");
    }
}

SYS_RUN(SmartLightEntry);
