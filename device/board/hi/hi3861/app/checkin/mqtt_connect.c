#include <stdio.h>
#include <string.h>
#include <unistd.h>

#include "MQTTClient.h"
#include "mqtt_connect.h"
#include "cmsis_os2.h"

/* ============================================
 * MQTT connection config (modifiable via MQTT_SetConfig)
 * ============================================ */
static const char *g_broker = "10.42.76.23";
static int g_port = 1883;
static const char *g_client_id = "hi3861-checkin";
static const char *g_username = "dem";
static const char *g_password = "123456";
static const char *g_cmd_topic = NULL;  /* NULL = no subscription */

/* Keep-alive loop interval (ms) */
#define MQTT_LOOP_INTERVAL_MS  1000

/* Reconnect delay (ms) */
#define MQTT_RECONNECT_DELAY_MS  5000

/* ============================================
 * Global variables
 * ============================================ */
static MQTTClient g_client;
static int g_mqtt_connected = 0;
static osMutexId_t g_mqtt_mutex = NULL;

/* Network object static to avoid dangling pointer */
static Network g_mqtt_net;

/* Sensor registry */
typedef struct {
    const char *topic;
    int interval_ms;
    MqttSensorReadFunc read_func;
    int elapsed_ms;
    int qos;
    int registered;
} SensorEntry;

static SensorEntry g_sensors[MQTT_SENSOR_MAX];
static int g_sensor_count = 0;

/* Command registry */
typedef struct {
    const char *cmd;
    MqttCmdHandlerFunc handler;
    int registered;
} CmdEntry;

static CmdEntry g_cmds[MQTT_CMD_MAX];
static int g_cmd_count = 0;

/* MQTT TX/RX buffers */
static unsigned char g_mqtt_buf[256];
static unsigned char g_mqtt_readbuf[256];
static char g_sensor_data_buf[MQTT_DATA_BUF_SIZE];
static char g_cmd_payload_buf[MQTT_DATA_BUF_SIZE];

/* ============================================
 * Internal function declarations
 * ============================================ */
static int MQTT_DoConnect(void);
static int MQTT_DoSubscribe(void);

/* ============================================
 * Mutex operations
 * ============================================ */
static void MQTT_Lock(void)
{
    if (g_mqtt_mutex != NULL) {
        osMutexAcquire(g_mqtt_mutex, osWaitForever);
    }
}

static void MQTT_Unlock(void)
{
    if (g_mqtt_mutex != NULL) {
        osMutexRelease(g_mqtt_mutex);
    }
}

/* ============================================
 * Config function
 * ============================================ */
void MQTT_SetConfig(const char *broker, int port,
                    const char *client_id,
                    const char *username,
                    const char *password,
                    const char *cmd_topic)
{
    if (broker != NULL) g_broker = broker;
    if (port > 0) g_port = port;
    if (client_id != NULL) g_client_id = client_id;
    if (username != NULL) g_username = username;
    if (password != NULL) g_password = password;
    /* cmd_topic can be NULL, meaning no command subscription */
    g_cmd_topic = cmd_topic;

    printf("[MQTT] Config set: broker=%s:%d, client=%s, user=%s, cmd_topic=%s\n",
           g_broker, g_port, g_client_id, g_username,
           g_cmd_topic ? g_cmd_topic : "(none)");
}

/* ============================================
 * Sensor registration
 * ============================================ */
int MQTT_RegisterSensor(const char *topic, int interval_ms, MqttSensorReadFunc read_func, int qos)
{
    if (topic == NULL || read_func == NULL || interval_ms <= 0) {
        printf("[MQTT] RegisterSensor: invalid params\n");
        return -1;
    }

    if (g_sensor_count >= MQTT_SENSOR_MAX) {
        printf("[MQTT] RegisterSensor: max %d sensors reached\n", MQTT_SENSOR_MAX);
        return -1;
    }

    g_sensors[g_sensor_count].topic = topic;
    g_sensors[g_sensor_count].interval_ms = interval_ms;
    g_sensors[g_sensor_count].read_func = read_func;
    g_sensors[g_sensor_count].elapsed_ms = 0;
    g_sensors[g_sensor_count].qos = qos;
    g_sensors[g_sensor_count].registered = 1;

    printf("[MQTT] Sensor registered: topic=%s, interval=%dms, qos=%d\n", topic, interval_ms, qos);
    g_sensor_count++;
    return 0;
}

/* ============================================
 * Command registration
 * ============================================ */
int MQTT_RegisterCmd(const char *cmd, MqttCmdHandlerFunc handler)
{
    if (cmd == NULL || handler == NULL) {
        printf("[MQTT] RegisterCmd: invalid params\n");
        return -1;
    }

    if (g_cmd_count >= MQTT_CMD_MAX) {
        printf("[MQTT] RegisterCmd: max %d cmds reached\n", MQTT_CMD_MAX);
        return -1;
    }

    g_cmds[g_cmd_count].cmd = cmd;
    g_cmds[g_cmd_count].handler = handler;
    g_cmds[g_cmd_count].registered = 1;

    printf("[MQTT] Cmd registered: cmd=%s\n", cmd);
    g_cmd_count++;
    return 0;
}

/* ============================================
 * Publish (thread-safe)
 * ============================================ */
int MQTT_PublishToTopic(const char *topic, const char *data)
{
    if (topic == NULL || data == NULL) {
        return -1;
    }

    if (!g_mqtt_connected) {
        printf("[MQTT] Publish failed: not connected\n");
        return -1;
    }

    MQTT_Lock();

    MQTTMessage msg;
    memset(&msg, 0, sizeof(msg));
    msg.payload = (void *)data;
    msg.payloadlen = strlen(data);
    msg.qos = QOS1;
    msg.retained = 0;
    msg.dup = 0;

    int rc = MQTTPublish(&g_client, topic, &msg);
    if (rc != 0) {
        printf("[MQTT] Publish to %s failed: %d\n", topic, rc);
        g_mqtt_connected = 0;  /* Mark disconnected, trigger reconnect */
        MQTT_Unlock();
        return -1;
    }

    MQTT_Unlock();

    printf("[MQTT] Published to %s: %s\n", topic, data);
    return 0;
}

/* ============================================
 * Simple JSON parser (extract cmd and value)
 * ============================================ */
static void JsonExtractValue(const char *json, const char *key, char *out_buf, int out_len)
{
    if (json == NULL || key == NULL || out_buf == NULL || out_len <= 0) {
        return;
    }

    out_buf[0] = '\0';

    /* Find "key" */
    char search_key[64];
    snprintf(search_key, sizeof(search_key), "\"%s\"", key);

    const char *pos = strstr(json, search_key);
    if (pos == NULL) {
        return;
    }

    /* Skip key and colon */
    pos += strlen(search_key);
    while (*pos == ' ' || *pos == ':' || *pos == '\t') {
        pos++;
    }

    /* Extract value */
    int i = 0;
    if (*pos == '"') {
        pos++;
        while (*pos != '"' && *pos != '\0' && i < out_len - 1) {
            out_buf[i++] = *pos++;
        }
    } else {
        while (*pos != ',' && *pos != '}' && *pos != '\0' && *pos != ' '
               && *pos != '\t' && *pos != '\r' && *pos != '\n' && i < out_len - 1) {
            out_buf[i++] = *pos++;
        }
    }
    out_buf[i] = '\0';
}

/* ============================================
 * Message receive callback
 * ============================================ */
static void MessageArrived(MessageData *md)
{
    MQTTMessage *message = md->message;

    printf("[MQTT] Received: %.*s\n", (int)message->payloadlen, (char *)message->payload);

    int copy_len = (int)message->payloadlen;
    if (copy_len >= MQTT_DATA_BUF_SIZE) {
        copy_len = MQTT_DATA_BUF_SIZE - 1;
    }
    memcpy(g_cmd_payload_buf, message->payload, copy_len);
    g_cmd_payload_buf[copy_len] = '\0';

    char cmd[32] = {0};
    char value[64] = {0};
    JsonExtractValue(g_cmd_payload_buf, "cmd", cmd, sizeof(cmd));
    JsonExtractValue(g_cmd_payload_buf, "value", value, sizeof(value));

    if (cmd[0] == '\0') {
        printf("[MQTT] No 'cmd' field in message, ignored\n");
        return;
    }

    for (int i = 0; i < g_cmd_count; i++) {
        if (g_cmds[i].registered && strcmp(g_cmds[i].cmd, cmd) == 0) {
            printf("[MQTT] Dispatching cmd: %s, value: %s\n", cmd, value);
            g_cmds[i].handler(value);
            return;
        }
    }

    printf("[MQTT] Unknown cmd: %s\n", cmd);
}

/* ============================================
 * MQTT connect and subscribe (internal)
 * ============================================ */
static int MQTT_DoConnect(void)
{
    int rc;

    NetworkInit(&g_mqtt_net);

    rc = NetworkConnect(&g_mqtt_net, g_broker, g_port);
    if (rc != 0) {
        printf("[MQTT] NetworkConnect to %s:%d failed: %d\n", g_broker, g_port, rc);
        return -1;
    }
    printf("[MQTT] Network connected to %s:%d\n", g_broker, g_port);

    MQTTClientInit(&g_client, &g_mqtt_net, 1000, g_mqtt_buf, sizeof(g_mqtt_buf),
                    g_mqtt_readbuf, sizeof(g_mqtt_readbuf));

    /* Note: Not using MQTTStartTask (creates extra thread, fails on Hi3861)
     * Instead, we call MQTTYield() in the main loop to handle recv/keepalive.
     */

    MQTTPacket_connectData data = MQTTPacket_connectData_initializer;
    data.willFlag = 0;
    data.MQTTVersion = 3;
    data.clientID.cstring = (char *)g_client_id;
    data.username.cstring = (char *)g_username;
    data.password.cstring = (char *)g_password;
    data.keepAliveInterval = 10;
    data.cleansession = 1;

    printf("[MQTT] Connecting as %s...\n", g_client_id);
    rc = MQTTConnect(&g_client, &data);
    if (rc != 0) {
        printf("[MQTT] MQTTConnect failed: %d\n", rc);
        return -1;
    }
    printf("[MQTT] Connected to broker successfully\n");
    g_mqtt_connected = 1;

    return 0;
}

static int MQTT_DoSubscribe(void)
{
    if (g_cmd_topic != NULL && g_cmd_count > 0) {
        int rc = MQTTSubscribe(&g_client, g_cmd_topic, QOS2, MessageArrived);
        if (rc != 0) {
            printf("[MQTT] Subscribe to %s failed: %d\n", g_cmd_topic, rc);
        } else {
            printf("[MQTT] Subscribed to %s\n", g_cmd_topic);
        }
    } else if (g_cmd_topic == NULL) {
        printf("[MQTT] No cmd_topic configured, skip subscription\n");
    }
    return 0;
}

/* ============================================
 * MQTT start (blocking, call in separate thread)
 * Supports auto reconnect
 * ============================================ */
int MQTT_Start(void)
{
    printf("[MQTT] Starting MQTT service...\n");
    printf("[MQTT] Broker: %s:%d\n", g_broker, g_port);
    printf("[MQTT] Client: %s, User: %s\n", g_client_id, g_username);
    printf("[MQTT] Sensors: %d, Commands: %d\n", g_sensor_count, g_cmd_count);
    printf("[MQTT] Cmd topic: %s\n", g_cmd_topic ? g_cmd_topic : "(none)");

    osMutexAttr_t mutex_attr = {0};
    g_mqtt_mutex = osMutexNew(&mutex_attr);
    if (g_mqtt_mutex == NULL) {
        printf("[MQTT] Warning: mutex create failed, thread safety not guaranteed\n");
    }

    if (MQTT_DoConnect() != 0) {
        printf("[MQTT] Initial connection failed, will retry...\n");
    } else {
        MQTT_DoSubscribe();
    }

    printf("[MQTT] Entering publish loop...\n");
    while (1) {
        if (!g_mqtt_connected) {
            printf("[MQTT] Connection lost, reconnecting in %dms...\n", MQTT_RECONNECT_DELAY_MS);
            usleep(MQTT_RECONNECT_DELAY_MS * 1000);

            NetworkDisconnect(&g_mqtt_net);

            if (MQTT_DoConnect() == 0) {
                MQTT_DoSubscribe();
                printf("[MQTT] Reconnected successfully\n");
            } else {
                printf("[MQTT] Reconnect failed, will retry\n");
                continue;
            }
        }

        /* Handle MQTT recv / keepalive (replaces MQTTStartTask thread) */
        if (g_mqtt_connected) {
            int rc = MQTTYield(&g_client, 100);
            if (rc != 0) {
                printf("[MQTT] Yield failed: %d, marking disconnected\n", rc);
                g_mqtt_connected = 0;
            }
        }

        for (int i = 0; i < g_sensor_count; i++) {
            if (!g_sensors[i].registered) continue;

            g_sensors[i].elapsed_ms += MQTT_LOOP_INTERVAL_MS;
            if (g_sensors[i].elapsed_ms < g_sensors[i].interval_ms) continue;

            g_sensors[i].elapsed_ms = 0;

            int len = g_sensors[i].read_func(g_sensor_data_buf, MQTT_DATA_BUF_SIZE);
            if (len <= 0) {
                continue;  /* No data this cycle (e.g. one-shot already done), skip silently */
            }

            MQTT_Lock();

            MQTTMessage msg;
            memset(&msg, 0, sizeof(msg));
            msg.payload = (void *)g_sensor_data_buf;
            msg.payloadlen = strlen(g_sensor_data_buf);
            msg.qos = g_sensors[i].qos;
            msg.retained = 0;
            msg.dup = 0;

            int rc = MQTTPublish(&g_client, g_sensors[i].topic, &msg);
            if (rc != 0) {
                printf("[MQTT] Publish to %s failed: %d\n", g_sensors[i].topic, rc);
                g_mqtt_connected = 0;
                MQTT_Unlock();
                continue;
            }

            MQTT_Unlock();

            printf("[MQTT] Published to %s: %s\n", g_sensors[i].topic, g_sensor_data_buf);
        }

        usleep(MQTT_LOOP_INTERVAL_MS * 1000);
    }

    return 0;
}
