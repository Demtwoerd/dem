#include <stdio.h>
#include <string.h>
#include <unistd.h>
#include "cmsis_os2.h"
#include "wifi_connect.h"
#include "mqtt_connect.h"
#include "sht30_driver.h"

#define CHECKIN_TASK_STACK_SIZE    4096
#define CHECKIN_TASK_PRIORITY      25

#define MQTT_HOST                  "10.42.76.240"
#define MQTT_PORT                  1883
#define MQTT_USER                  "lgd"
#define MQTT_PASS                  "12345678"
#define MQTT_TOPIC                 "class/iot26/checkin"

#define DEVICE_ID                  "05"
#define USER_NAME                  "张三"

static osThreadId_t g_checkinTaskId = NULL;

static void CheckinTask(const char *arg)
{
    (void)arg;
    
    printf("Checkin task started\r\n");
    
    if (WifiConnect() != 0) {
        printf("WiFi connect failed\r\n");
        return;
    }
    printf("WiFi connected\r\n");
    
    if (MqttConnect(MQTT_HOST, MQTT_PORT, MQTT_USER, MQTT_PASS) != 0) {
        printf("MQTT connect failed\r\n");
        return;
    }
    printf("MQTT connected\r\n");
    
    Sht30Init();
    printf("SHT30 initialized\r\n");
    
    while (1) {
        float temp = 0.0f;
        float humidity = 0.0f;
        
        if (Sht30Read(&temp, &humidity) == 0) {
            char payload[128];
            snprintf(payload, sizeof(payload), 
                "{\"id\":\"%s\",\"name\":\"%s\",\"time\":\"%02d:%02d:%02d\",\"temp\":\"%.1f\"}",
                DEVICE_ID, USER_NAME,
                osGetSysTimer() / 3600000 % 24,
                osGetSysTimer() / 60000 % 60,
                osGetSysTimer() / 1000 % 60,
                temp);
            
            printf("Publishing: %s\r\n", payload);
            MqttPublish(MQTT_TOPIC, payload, strlen(payload));
        } else {
            printf("SHT30 read failed\r\n");
        }
        
        osDelay(5000);
    }
}

void CheckinTempAppInit(void)
{
    osThreadAttr_t attr;
    
    memset(&attr, 0, sizeof(attr));
    attr.name = "CheckinTask";
    attr.attr_bits = 0U;
    attr.cb_mem = NULL;
    attr.cb_size = 0U;
    attr.stack_mem = NULL;
    attr.stack_size = CHECKIN_TASK_STACK_SIZE;
    attr.priority = CHECKIN_TASK_PRIORITY;
    
    g_checkinTaskId = osThreadNew((osThreadFunc_t)CheckinTask, NULL, &attr);
    if (g_checkinTaskId == NULL) {
        printf("Failed to create checkin task\r\n");
    }
}
