#include <stdio.h>
#include <string.h>
#include "cmsis_os2.h"
#include "mqtt_client.h"

#define MQTT_CLIENT_ID             "hi3861_checkin_05"
#define MQTT_KEEPALIVE             60

static mqtt_client_t *g_mqttClient = NULL;

static void MqttEventCallback(mqtt_client_t *client, void *arg, mqtt_event_t event)
{
    (void)arg;
    
    switch (event) {
        case MQTT_EVENT_CONNECTED:
            printf("MQTT event: connected\r\n");
            break;
        case MQTT_EVENT_DISCONNECTED:
            printf("MQTT event: disconnected\r\n");
            break;
        case MQTT_EVENT_PUBLISHED:
            printf("MQTT event: published\r\n");
            break;
        case MQTT_EVENT_SUBSCRIBED:
            printf("MQTT event: subscribed\r\n");
            break;
        case MQTT_EVENT_UNSUBSCRIBED:
            printf("MQTT event: unsubscribed\r\n");
            break;
        case MQTT_EVENT_DATA:
            printf("MQTT event: data received\r\n");
            break;
        default:
            printf("MQTT event: unknown (%d)\r\n", event);
            break;
    }
}

int MqttConnect(const char *host, int port, const char *user, const char *pass)
{
    mqtt_client_config_t config;
    
    memset(&config, 0, sizeof(config));
    config.host = host;
    config.port = port;
    config.client_id = MQTT_CLIENT_ID;
    config.username = user;
    config.password = pass;
    config.keepalive = MQTT_KEEPALIVE;
    config.event_cb = MqttEventCallback;
    
    g_mqttClient = mqtt_client_new(&config);
    if (g_mqttClient == NULL) {
        printf("Failed to create MQTT client\r\n");
        return -1;
    }
    
    if (mqtt_client_connect(g_mqttClient) != 0) {
        printf("Failed to connect MQTT\r\n");
        mqtt_client_free(g_mqttClient);
        g_mqttClient = NULL;
        return -1;
    }
    
    return 0;
}

void MqttDisconnect(void)
{
    if (g_mqttClient != NULL) {
        mqtt_client_disconnect(g_mqttClient);
        mqtt_client_free(g_mqttClient);
        g_mqttClient = NULL;
    }
}

int MqttPublish(const char *topic, const char *payload, size_t len)
{
    if (g_mqttClient == NULL) {
        printf("MQTT client not initialized\r\n");
        return -1;
    }
    
    return mqtt_client_publish(g_mqttClient, topic, payload, len, MQTT_QOS_0, 0);
}

int MqttSubscribe(const char *topic)
{
    if (g_mqttClient == NULL) {
        printf("MQTT client not initialized\r\n");
        return -1;
    }
    
    return mqtt_client_subscribe(g_mqttClient, topic, MQTT_QOS_0, NULL);
}
