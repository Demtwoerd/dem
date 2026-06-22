#include <stdio.h>
#include <string.h>
#include "i2c_bus.h"

#define SHT30_I2C_ADDR             0x44
#define SHT30_CMD_MEASURE_HIGH     0x2C06

int Sht30Init(void)
{
    if (I2cBusInit() != 0) {
        printf("I2C bus init failed\r\n");
        return -1;
    }
    printf("SHT30 I2C bus initialized\r\n");
    return 0;
}

int Sht30Read(float *temp, float *humidity)
{
    uint8_t cmd[2] = {0x2C, 0x06};
    uint8_t data[6] = {0};
    
    if (I2cBusWrite(SHT30_I2C_ADDR, cmd, sizeof(cmd)) != 0) {
        printf("SHT30 write command failed\r\n");
        return -1;
    }
    
    usleep(15000);
    
    if (I2cBusRead(SHT30_I2C_ADDR, data, sizeof(data)) != 0) {
        printf("SHT30 read data failed\r\n");
        return -1;
    }
    
    uint16_t rawTemp = (data[0] << 8) | data[1];
    uint16_t rawHumidity = (data[3] << 8) | data[4];
    
    *temp = -45.0f + 175.0f * ((float)rawTemp / 65535.0f);
    *humidity = 100.0f * ((float)rawHumidity / 65535.0f);
    
    printf("SHT30: temp=%.1fC, humidity=%.1f%%\r\n", *temp, *humidity);
    return 0;
}
