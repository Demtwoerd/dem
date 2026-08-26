/**
 * @file sht30_driver.c
 * @brief SHT30 temperature/humidity sensor driver
 *
 * Independent implementation for checkin system.
 * Uses I2C1 (GPIO0=SDA, GPIO1=SCL) to communicate with SHT30.
 */

#include <stdio.h>
#include <stdint.h>

#include "cmsis_os2.h"
#include "hi_io.h"
#include "hi_gpio.h"
#include "hi_i2c.h"
#include "sht30_driver.h"

/* SHT30 I2C address (8-bit) */
#define SHT30_ADDR          0x88

/* SHT30 I2C baudrate */
#define SHT30_BAUDRATE      (40 * 1000)

/* Temperature calculation constants */
#define SHT30_CONSTANT_1    175
#define SHT30_CONSTANT_2    45
#define SHT30_CONSTANT_3    100

/* I2C1 pin config */
#define I2C1_SDA_GPIO       HI_GPIO_IDX_0
#define I2C1_SCL_GPIO       HI_GPIO_IDX_1
#define IOT_I2C_IDX_1       1

/* ============================================
 * GPIO and I2C initialization
 * ============================================ */
void SHT30_GPIO_Init(void)
{
    hi_gpio_init();
    hi_io_set_func(I2C1_SDA_GPIO, HI_IO_FUNC_GPIO_0_I2C1_SDA);
    hi_io_set_func(I2C1_SCL_GPIO, HI_IO_FUNC_GPIO_1_I2C1_SCL);
    hi_i2c_init(IOT_I2C_IDX_1, SHT30_BAUDRATE);
}

/* ============================================
 * SHT30 software reset
 * ============================================ */
int SHT30_Reset(void)
{
    uint8_t send_data[2] = { 0x30, 0xA2 };

    hi_i2c_data i2c_data;
    i2c_data.receive_buf = NULL;
    i2c_data.receive_len = 0;
    i2c_data.send_buf = send_data;
    i2c_data.send_len = 2;

    int ret = hi_i2c_write(IOT_I2C_IDX_1, SHT30_ADDR, &i2c_data);
    if (ret != 0) {
        printf("[SHT30] Reset failed!\r\n");
        return -1;
    }
    return 0;
}

/* ============================================
 * SHT30 initialization (single shot mode)
 * ============================================ */
int SHT30_Init(void)
{
    uint8_t send_data[2] = { 0x22, 0x36 };

    hi_i2c_data i2c_data;
    i2c_data.receive_buf = NULL;
    i2c_data.receive_len = 0;
    i2c_data.send_buf = send_data;
    i2c_data.send_len = 2;

    int ret = hi_i2c_write(IOT_I2C_IDX_1, SHT30_ADDR, &i2c_data);
    if (ret != 0) {
        printf("[SHT30] Init failed!\r\n");
        return -1;
    }
    return 0;
}

/* ============================================
 * CRC check for data integrity
 * ============================================ */
static int SHT30_CheckCrc(uint8_t data[], uint8_t nbrOfBytes, uint8_t checksum)
{
    uint8_t crc = 0xFF;
    uint8_t bit = 0;
    uint8_t byteCtr;
    const int16_t POLYNOMIAL = 0x131;

    for (byteCtr = 0; byteCtr < nbrOfBytes; ++byteCtr) {
        crc ^= (data[byteCtr]);
        for (bit = 8; bit > 0; --bit) {
            if (crc & 0x80)
                crc = (crc << 1) ^ POLYNOMIAL;
            else
                crc = (crc << 1);
        }
    }

    return (crc != checksum) ? 1 : 0;
}

/* ============================================
 * Calculate temperature in Celsius
 * ============================================ */
static float SHT30_CalcTemperatureC(uint16_t u16st)
{
    float temperatureC = 0;
    u16st &= ~0x0003;
    temperatureC = (SHT30_CONSTANT_1 * (float)u16st / 0xffff - SHT30_CONSTANT_2);
    return temperatureC;
}

/* ============================================
 * Calculate relative humidity
 * ============================================ */
static float SHT30_CalcRH(uint16_t u16sRH)
{
    float humidityRH = 0;
    u16sRH &= ~0x0003;
    humidityRH = (SHT30_CONSTANT_3 * (float)u16sRH / 0xffff);
    return humidityRH;
}

/* ============================================
 * Trigger a single-shot measurement
 * ============================================ */
static int SHT30_TriggerMeasurement(void)
{
    uint8_t send_data[2] = { 0x22, 0x36 };

    hi_i2c_data i2c_data;
    i2c_data.receive_buf = NULL;
    i2c_data.receive_len = 0;
    i2c_data.send_buf = send_data;
    i2c_data.send_len = 2;

    int ret = hi_i2c_write(IOT_I2C_IDX_1, SHT30_ADDR, &i2c_data);
    if (ret != 0) {
        printf("[SHT30] Trigger measurement failed!\r\n");
        return -1;
    }
    return 0;
}

/* ============================================
 * Read temperature and humidity data
 * ============================================ */
int SHT30_ReadData(float *temp, float *humi)
{
    uint8_t data[3];
    uint16_t dat, tmp;
    uint8_t SHT3X_Data_Buffer[6];
    int crc_ok = 1;

    /* Trigger a new measurement before each read */
    if (SHT30_TriggerMeasurement() != 0) {
        return -1;
    }

    /* Wait for measurement to complete (~15ms for medium repeatability) */
    osDelay(3);  /* ~15ms at 10ms/tick on Hi3861 */

    hi_i2c_data sht30_i2c_data = { 0 };
    uint8_t send_data[2] = { 0xE0, 0x00 };
    sht30_i2c_data.send_buf = send_data;
    sht30_i2c_data.send_len = sizeof(send_data);
    sht30_i2c_data.receive_buf = SHT3X_Data_Buffer;
    sht30_i2c_data.receive_len = sizeof(SHT3X_Data_Buffer);

    int ret = hi_i2c_writeread(IOT_I2C_IDX_1, SHT30_ADDR, &sht30_i2c_data);
    if (ret != 0) {
        printf("[SHT30] Read data failed!\r\n");
        return -1;
    }

    /* Check temperature CRC */
    data[0] = SHT3X_Data_Buffer[0];
    data[1] = SHT3X_Data_Buffer[1];
    data[2] = SHT3X_Data_Buffer[2];

    tmp = SHT30_CheckCrc(data, 2, data[2]);
    if (!tmp) {
        dat = ((uint16_t)data[0] << 8) | data[1];
        *temp = SHT30_CalcTemperatureC(dat);
    } else {
        crc_ok = 0;
    }

    /* Check humidity CRC */
    data[0] = SHT3X_Data_Buffer[3];
    data[1] = SHT3X_Data_Buffer[4];
    data[2] = SHT3X_Data_Buffer[5];

    tmp = SHT30_CheckCrc(data, 2, data[2]);
    if (!tmp) {
        dat = ((uint16_t)data[0] << 8) | data[1];
        *humi = SHT30_CalcRH(dat);
    } else {
        crc_ok = 0;
    }

    return crc_ok ? 0 : -1;
}
