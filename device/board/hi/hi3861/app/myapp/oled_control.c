/**
 * @file oled_control.c
 * @brief SSD1306 OLED 亮灭控制 (HiSpark_WiFi_IoT_OLED_VER.A)
 *
 * 硬件: HiSpark_WiFi_IoT_OLED_VER.A (128x64 SSD1306, I2C)
 * 引脚: I2C0_SCL = GPIO9, I2C0_SDA = GPIO10
 * 地址: 0x3C (7-bit) -> 0x78 (写给 hi_i2c API)
 *
 * 功能:
 *   1. OLED 初始化 (I2C0 + SSD1306 初始化序列)
 *   2. OLED 亮 / 灭切换 (Display ON/OFF)
 *   3. 20 秒内每 2 秒切换一次亮灭，方便观察效果
 */

#include <stdio.h>
#include <string.h>
#include "ohos_init.h"
#include "cmsis_os2.h"
#include "hi_io.h"
#include "hi_gpio.h"
#include "hi_i2c.h"

/* ========== I2C 引脚配置 ========== */
#define OLED_I2C_IDX        HI_I2C_IDX_0        /* I2C0 */
#define OLED_I2C_SCL        HI_IO_NAME_GPIO_14  /* GPIO14 -> I2C0_SCL */
#define OLED_I2C_SDA        HI_IO_NAME_GPIO_13  /* GPIO13 -> I2C0_SDA */
#define OLED_I2C_BAUDRATE   (100 * 1000)        /* 100 kHz */

#define OLED_I2C_RST        HI_IO_NAME_GPIO_12  /* GPIO12 -> RST */

/* ========== KEY 引脚配置 ========== */
#define KEY_S1_GPIO         HI_IO_NAME_GPIO_5   /* S1 -> GPIO5 */
#define KEY_S2_GPIO         HI_IO_NAME_GPIO_6   /* S2 -> GPIO6 */
#define KEY_FILTER_MS       50                  /* Debounce filter: 50ms */

/* ========== SSD1306 参数 ========== */
#define OLED_ADDR           0x78                /* I2C 8-bit 地址 (0x3C << 1) */
#define OLED_WIDTH          128
#define OLED_HEIGHT         64

/* ========== SSD1306 命令字 ========== */
#define SSD1306_DISPLAYOFF          0xAE
#define SSD1306_DISPLAYON           0xAF
#define SSD1306_SETDISPLAYCLOCKDIV  0xD5
#define SSD1306_SETMULTIPLEX        0xA8
#define SSD1306_SETDISPLAYOFFSET    0xD3
#define SSD1306_SETSTARTLINE        0x40
#define SSD1306_CHARGEPUMP          0x8D
#define SSD1306_MEMORYMODE          0x20
#define SSD1306_SEGREMAP            0xA1
#define SSD1306_COMSCANDEC          0xC8
#define SSD1306_SETCOMPINS          0xDA
#define SSD1306_SETCONTRAST         0x81
#define SSD1306_SETPRECHARGE        0xD9
#define SSD1306_SETVCOMDESELECT     0xDB
#define SSD1306_DISPLAYALLON_RESUME 0xA4
#define SSD1306_NORMALDISPLAY       0xA6
#define SSD1306_DEACTIVATE_SCROLL   0x2E

/* ========== 内部函数: 向 OLED 发送命令 ========== */
static int oled_write_cmd(uint8_t cmd)
{
    hi_i2c_data i2c_data;
    uint8_t buf[2] = {0x00, cmd};   /* 0x00 = 命令模式 */

    i2c_data.send_buf    = buf;
    i2c_data.send_len    = sizeof(buf);
    i2c_data.receive_buf = NULL;
    i2c_data.receive_len = 0;

    return hi_i2c_write(OLED_I2C_IDX, OLED_ADDR, &i2c_data);
}

/* ========== 内部函数: 向 OLED 发送数据 ========== */
static int oled_write_data(uint8_t data)
{
    hi_i2c_data i2c_data;
    uint8_t buf[2] = {0x40, data};   /* 0x40 = 数据模式 */

    i2c_data.send_buf    = buf;
    i2c_data.send_len    = sizeof(buf);
    i2c_data.receive_buf = NULL;
    i2c_data.receive_len = 0;

    return hi_i2c_write(OLED_I2C_IDX, OLED_ADDR, &i2c_data);
}

/* ========== 初始化 OLED 硬件 (SSD1306 寄存器序列) ========== */
static int oled_hw_init(void)
{
    int ret;

    /* 1. 先发送软件复位命令 */
    ret = oled_write_cmd(0xE2);
    if (ret != HI_ERR_SUCCESS) return -1;
    osDelay(10);  /* 等待复位完成 */

    /* 2. 完整的 SSD1306 128x64 初始化序列 */
    uint8_t init_cmds[] = {
        SSD1306_DISPLAYOFF,                  /* 0xAE: 关闭显示 */
        SSD1306_SETDISPLAYCLOCKDIV, 0x80,    /* 0xD5: 时钟分频 */
        SSD1306_SETMULTIPLEX,       0x3F,    /* 0xA8: 多路复用 = 64-1 */
        SSD1306_SETDISPLAYOFFSET,   0x00,    /* 0xD3: 显示偏移 = 0 */
        SSD1306_SETSTARTLINE | 0x00,         /* 0x40: 起始行 = 0 */
        SSD1306_CHARGEPUMP,         0x14,    /* 0x8D: 电荷泵使能 (3.3V 供电) */
        SSD1306_MEMORYMODE,         0x00,    /* 0x20: 水平寻址模式 */
        SSD1306_SEGREMAP,                     /* 0xA1: 列映射反向 */
        SSD1306_COMSCANDEC,                   /* 0xC8: COM 扫描从下到上 */
        SSD1306_SETCOMPINS,         0x12,    /* 0xDA: COM 引脚配置 */
        SSD1306_SETCONTRAST,        0xFF,    /* 0x81: 对比度 = 最高 (0xFF) */
        SSD1306_SETPRECHARGE,       0xF1,    /* 0xD9: 预充电时间 */
        SSD1306_SETVCOMDESELECT,    0x40,    /* 0xDB: VCOMH 取消选择电压 */
        SSD1306_DISPLAYALLON_RESUME,          /* 0xA4: 显示 RAM 内容 */
        SSD1306_NORMALDISPLAY,                /* 0xA6: 正常显示 (非反白) */
        SSD1306_DEACTIVATE_SCROLL,            /* 0x2E: 停用滚动 */
        SSD1306_DISPLAYON,                   /* 0xAF: 打开显示 */
    };

    for (size_t i = 0; i < sizeof(init_cmds); i++) {
        ret = oled_write_cmd(init_cmds[i]);
        if (ret != HI_ERR_SUCCESS) {
        printf("[OLED] Init cmd[%u]=0x%02X failed! ret=%d\n", (unsigned)i, init_cmds[i], ret);
            return -1;
        }
    }

    printf("[OLED] SSD1306 init OK\n");
    return 0;
}

/* ========== 填充 OLED 显存 ========== */
static int oled_fill(uint8_t data)
{
    int ret;
    for (uint8_t page = 0; page < 8; page++) {
        oled_write_cmd(0xB0 + page);
        oled_write_cmd(0x00);
        oled_write_cmd(0x10);
        for (uint8_t col = 0; col < OLED_WIDTH; col++) {
            ret = oled_write_data(data);
            if (ret != HI_ERR_SUCCESS) return -1;
        }
    }
    return 0;
}

/* ========== 公开 API：OLED 开 ========== */
int Oled_On(void)
{
    printf("[OLED] Turning ON ...\n");
    return oled_write_cmd(SSD1306_DISPLAYON);
}

/* ========== 公开 API：OLED 关 ========== */
int Oled_Off(void)
{
    printf("[OLED] Turning OFF ...\n");
    return oled_write_cmd(SSD1306_DISPLAYOFF);
}

/* ========== 公开 API：OLED 初始化 ========== */
int Oled_Init(void)
{
    printf("[OLED] Initializing OLED on I2C0 ...\n");
    return oled_hw_init();
}

/* ========== 公开 API：OLED 反初始化 ========== */
int Oled_Deinit(void)
{
    return hi_i2c_deinit(OLED_I2C_IDX);
}

/* I2C 地址扫描：探测 0x00~0x7F 范围内哪些设备响应 */
static void i2c_scan(void)
{
    printf("[I2C] Scanning bus on I2C0...\n");
    int found = 0;
    for (uint8_t addr_7bit = 0x03; addr_7bit < 0x78; addr_7bit++) {
        hi_i2c_data i2c_data = {0};
        uint8_t dummy = 0x00;
        i2c_data.send_buf = &dummy;
        i2c_data.send_len = 1;
        i2c_data.receive_buf = NULL;
        i2c_data.receive_len = 0;
        uint16_t addr_8bit = (addr_7bit << 1);
        hi_u32 ret = hi_i2c_write(OLED_I2C_IDX, addr_8bit, &i2c_data);
        if (ret == HI_ERR_SUCCESS) {
            printf("  -> Found device at 7-bit addr 0x%02X (8-bit write: 0x%02X)\n", addr_7bit, addr_8bit);
            found++;
        }
    }
    if (found == 0) {
        printf("[I2C] No device found! Please check wiring.\n");
    } else {
        printf("[I2C] Scan complete, %d device(s) found.\n", found);
    }
}

/* ========== KEY init: input + pull-up ========== */
static void KeyInit(void)
{
    hi_io_set_func(KEY_S1_GPIO, HI_IO_FUNC_GPIO_5_GPIO);
    hi_io_set_pull(KEY_S1_GPIO, HI_IO_PULL_UP);
    hi_gpio_set_dir(HI_GPIO_IDX_5, HI_GPIO_DIR_IN);

    hi_io_set_func(KEY_S2_GPIO, HI_IO_FUNC_GPIO_6_GPIO);
    hi_io_set_pull(KEY_S2_GPIO, HI_IO_PULL_UP);
    hi_gpio_set_dir(HI_GPIO_IDX_6, HI_GPIO_DIR_IN);

    printf("[KEY] S1(GPIO5) + S2(GPIO6) initialized (pull-up)\n");
}

/* ========== KEY scan with debounce ========== */
static int KeyScan(hi_gpio_idx key_idx)
{
    hi_gpio_value val = HI_GPIO_VALUE1;
    hi_gpio_get_input_val(key_idx, &val);
    if (val == HI_GPIO_VALUE0) {
        osDelay(KEY_FILTER_MS);  /* debounce */
        hi_gpio_get_input_val(key_idx, &val);
        if (val == HI_GPIO_VALUE0) {
            /* wait for release */
            while (val == HI_GPIO_VALUE0) {
                osDelay(10);
                hi_gpio_get_input_val(key_idx, &val);
            }
            return 1;  /* pressed */
        }
    }
    return 0;
}

static int KeyScanRaw(hi_gpio_idx key_idx)
{
    hi_gpio_value val = HI_GPIO_VALUE1;
    hi_gpio_get_input_val(key_idx, &val);
    return (val == HI_GPIO_VALUE0) ? 1 : 0;
}

static void OledDemoTask(void)
{
    int oled_on = 1;

    printf("\n===== OLED Demo Start =====\n");
    printf("[KEY] Press S1 to toggle OLED ON/OFF\n");

    /* Init I2C + OLED */
    hi_gpio_init();

    hi_io_set_func(OLED_I2C_RST, HI_IO_FUNC_GPIO_12_GPIO);
    hi_gpio_set_dir(HI_GPIO_IDX_12, HI_GPIO_DIR_OUT);
    hi_gpio_set_ouput_val(HI_GPIO_IDX_12, HI_GPIO_VALUE1);
    osDelay(50);

    hi_io_set_func(OLED_I2C_SCL, HI_IO_FUNC_GPIO_14_I2C0_SCL);
    hi_io_set_func(OLED_I2C_SDA, HI_IO_FUNC_GPIO_13_I2C0_SDA);
    hi_io_set_pull(OLED_I2C_SCL, HI_IO_PULL_UP);
    hi_io_set_pull(OLED_I2C_SDA, HI_IO_PULL_UP);
    hi_u32 ret = hi_i2c_init(OLED_I2C_IDX, OLED_I2C_BAUDRATE);
    if (ret != HI_ERR_SUCCESS) {
        printf("[OLED] I2C0 init failed! ret=%d\n", ret);
        return;
    }

    i2c_scan();

    ret = Oled_Init();
    if (ret != 0) {
        printf("[OLED] Init FAILED!\n");
        return;
    }

    oled_fill(0xFF);
    printf("[OLED] Screen filled WHITE\n");
    Oled_On();

    /* Init keys */
    KeyInit();

    while (1) {
        int s1 = KeyScanRaw(HI_GPIO_IDX_5);
        int s2 = KeyScanRaw(HI_GPIO_IDX_6);
        printf("[KEY] GPIO5=%d GPIO6=%d\n", s1, s2);

        if (KeyScan(HI_GPIO_IDX_5)) {
            oled_on = !oled_on;
            if (oled_on) {
                printf("[KEY] S1 pressed -> OLED ON\n");
                Oled_On();
            } else {
                printf("[KEY] S1 pressed -> OLED OFF\n");
                Oled_Off();
            }
        }
        osDelay(500);  /* 500ms poll interval */
    }
}

/* ========== 系统入口 ========== */
static void OledEntry(void)
{
    osThreadAttr_t attr = {0};

    attr.name       = "OledTask";
    attr.attr_bits  = 0U;
    attr.cb_mem     = NULL;
    attr.cb_size    = 0U;
    attr.stack_mem  = NULL;
    attr.stack_size = 4096;
    attr.priority   = 25;

    if (osThreadNew((osThreadFunc_t)OledDemoTask, NULL, &attr) == NULL) {
        printf("[OLED] Failed to create OledTask!\n");
    }
}

SYS_RUN(OledEntry);
