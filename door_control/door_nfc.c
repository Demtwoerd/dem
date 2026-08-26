#include <stdio.h>
#include <string.h>
#include "door_nfc.h"
#include "iot_i2c.h"
#include "iot_gpio.h"
#include "iot_gpio_ex.h"
#include "iot_errno.h"

/* I2C 读写辅助 */
static unsigned int nfc_write_read(unsigned char regH, unsigned char regL,
                                   unsigned char *sendBuf, unsigned char sendLen,
                                   unsigned char *recvBuf, unsigned char recvLen)
{
    unsigned char cmd[2] = {regH, regL};
    IoTI2cWrite(NFC_I2C_IDX, NFC_I2C_ADDR & 0xFE, cmd, 2);
    if (recvBuf && recvLen > 0) {
        IoTI2cRead(NFC_I2C_IDX, NFC_I2C_ADDR | 0x01, recvBuf, recvLen);
    }
    return 0;
}

/* 读寄存器 */
static unsigned char nfc_read_reg(unsigned short addr)
{
    unsigned char val = 0;
    nfc_write_read((addr >> 8) & 0xFF, addr & 0xFF, NULL, 0, &val, 1);
    return val;
}

/* 写寄存器 */
static void nfc_write_reg(unsigned short addr, unsigned char data)
{
    unsigned char buf[3] = {(addr >> 8) & 0xFF, addr & 0xFF, data};
    IoTI2cWrite(NFC_I2C_IDX, NFC_I2C_ADDR & 0xFE, buf, 3);
}

/* 读 FIFO */
static void nfc_read_fifo(unsigned char len, unsigned char *buf)
{
    nfc_write_read(0xFF, 0xF0, NULL, 0, buf, len);
}

/* NFC 初始化 */
void nfc_init(void)
{
    /* GPIO13/14 配置为 I2C */
    IoTGpioInit(13);
    IoSetFunc(13, IOT_IO_FUNC_GPIO_13_I2C0_SDA);
    IoTGpioInit(14);
    IoSetFunc(14, IOT_IO_FUNC_GPIO_14_I2C0_SCL);

    /* I2C 初始化 */
    IoTI2cInit(NFC_I2C_IDX, NFC_I2C_BAUDRATE);
    IoTI2cSetBaudrate(NFC_I2C_IDX, NFC_I2C_BAUDRATE);

    /* 清除 FIFO */
    nfc_write_reg(FIFO_FLUSH_REG, 0xFF);

    printf("[nfc] init ok\r\n");
}

/* 检测是否有 NFC 卡片靠近
 * 返回值：1 检测到刷卡，0 无
 */
int nfc_detect_card(void)
{
    unsigned char irq = nfc_read_reg(MAIN_IRQ_REG);

    /* 检查是否有 RX 完成中断 */
    if (irq & MAIN_IRQ_RX_DONE) {
        unsigned char fifo_cnt = nfc_read_reg(FIFO_WORDCNT_REG) & 0x3F;
        if (fifo_cnt > 0) {
            unsigned char tmp[32] = {0};
            nfc_read_fifo(fifo_cnt > 32 ? 32 : fifo_cnt, tmp);
        }
        /* 清除 FIFO，准备下一次检测 */
        nfc_write_reg(FIFO_FLUSH_REG, 0xFF);
        return 1;
    }

    /* 辅助中断也要清 FIFO */
    if (irq & MAIN_IRQ_AUX) {
        nfc_read_reg(AUX_IRQ_REG);
        nfc_write_reg(FIFO_FLUSH_REG, 0xFF);
    }

    return 0;
}
