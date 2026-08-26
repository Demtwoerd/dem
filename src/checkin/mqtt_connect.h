#ifndef __MQTT_CONNECT_H__

#define __MQTT_CONNECT_H__

#include <stdint.h>

/* ============================================
 * Framework config
 * ============================================ */

/** Max registered sensors */
#define MQTT_SENSOR_MAX     8

/** Max registered commands */
#define MQTT_CMD_MAX        8

/** Sensor data buffer size */
#define MQTT_DATA_BUF_SIZE  256

/* ============================================
 * Device config (must call before MQTT_Start())
 * ============================================ */

/**
 * @brief Set MQTT connection config
 *
 * Must call before MQTT_Start().
 *
 * @param broker     Broker address, e.g. "10.42.76.23"
 * @param port      Broker port, e.g. 1883
 * @param client_id Client ID
 * @param username  Auth username
 * @param password  Auth password
 * @param cmd_topic Command subscription topic; NULL means no subscription
 */
void MQTT_SetConfig(const char *broker, int port,
                    const char *client_id,
                    const char *username,
                    const char *password,
                    const char *cmd_topic);

/* ============================================
 * Sensor registration
 * ============================================ */

/**
 * @brief Sensor data read callback type
 *
 * Format sensor data as JSON string into buf.
 *
 * @param buf     Data buffer
 * @param buf_len Buffer size
 * @return Bytes written (excluding '\0'), -1 on failure
 */
typedef int (*MqttSensorReadFunc)(char *buf, int buf_len);

/**
 * @brief Register a sensor to MQTT publish queue
 *
 * Must call before MQTT_Start().
 *
 * @param topic       Publish topic
 * @param interval_ms Publish interval in ms
 * @param read_func   Sensor data read callback
 * @param qos         QoS level (0, 1, or 2)
 * @return 0 on success, -1 on failure
 */
int MQTT_RegisterSensor(const char *topic, int interval_ms, MqttSensorReadFunc read_func, int qos);

/* ============================================
 * Command registration
 * ============================================ */

/**
 * @brief Command handler callback type
 *
 * @param value Command parameter string
 */
typedef void (*MqttCmdHandlerFunc)(const char *value);

/**
 * @brief Register a command handler
 *
 * @param cmd     Command name
 * @param handler Command handler callback
 * @return 0 on success, -1 on failure
 */
int MQTT_RegisterCmd(const char *cmd, MqttCmdHandlerFunc handler);

/* ============================================
 * MQTT core functions
 * ============================================ */

/**
 * @brief Start MQTT service (blocking, run in separate thread)
 *
 * Connect to broker, subscribe cmd topic, enter sensor publish loop.
 * Supports auto reconnect on disconnect.
 *
 * @return 0 on success, -1 on failure
 */
int MQTT_Start(void);

/**
 * @brief Publish message to topic (thread-safe, on-demand)
 *
 * @param topic Publish topic
 * @param data  Message content string
 * @return 0 on success, -1 on failure
 */
int MQTT_PublishToTopic(const char *topic, const char *data);

#endif
