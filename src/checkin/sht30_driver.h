#ifndef SHT30_DRIVER_H
#define SHT30_DRIVER_H

/**
 * @brief Initialize GPIO and I2C for SHT30
 */
void SHT30_GPIO_Init(void);

/**
 * @brief Initialize SHT30 sensor (trigger single-shot measurement)
 * @return 0 on success, -1 on failure
 */
int SHT30_Init(void);

/**
 * @brief SHT30 software reset
 * @return 0 on success, -1 on failure
 */
int SHT30_Reset(void);

/**
 * @brief Read temperature and humidity from SHT30
 * @param[out] temp temperature in Celsius
 * @param[out] humi humidity in %RH
 * @return 0 on success, -1 on failure
 */
int SHT30_ReadData(float *temp, float *humi);

#endif /* SHT30_DRIVER_H */
