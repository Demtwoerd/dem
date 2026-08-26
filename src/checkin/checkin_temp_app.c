/**
 * @file checkin_temp_app.c
 * @brief Checkin System - Step4: MQTT checkin with HTTP time + temperature
 *
 * WiFi connect -> HTTP time sync -> SHT30 init -> MQTT publish checkin + temp
 *
 * Data format: {"id":"01","name":"ZhangSan","time":"14:35:22","temp":"25.5"}
 */

#include <stdio.h>
#include <string.h>
#include <time.h>

#include "ohos_init.h"
#include "cmsis_os2.h"
#include "lwip/sockets.h"
#include "lwip/netdb.h"
#include "wifi_connect.h"
#include "mqtt_connect.h"
#include "sht30_driver.h"

/* ============================================
 * Student info config - MODIFY THESE
 * ============================================ */
#define BOX_NUM        "01"       /* Experiment box number (2 digits) */
#define STUDENT_NAME   "gxw"

/* ============================================
 * MQTT config
 * ============================================ */
#define MQTT_BROKER     "10.42.76.240"
#define MQTT_PORT       1883
#define MQTT_USERNAME   "lgd"
#define MQTT_PASSWORD   "123456"
#define MQTT_TOPIC      "class/iot26/checkin"

/* ============================================
 * HTTP time sync config
 * Uses HTTP HEAD to get Date header from server.
 * More reliable than NTP (UDP 123 often blocked).
 * ============================================ */
#define HTTP_TIME_HOST       "www.baidu.com"
#define HTTP_TIME_PORT       80
#define HTTP_TIME_TIMEOUT_MS 5000

/* Beijing time offset: UTC+8 */
#define TIMEZONE_OFFSET_SEC  (8 * 3600)

/* Time offset: local_time = uptime + g_time_offset */
static int64_t g_time_offset = 0;

/* Convert date components to Unix timestamp (UTC) */
static uint32_t DateToUnix(int year, int mon, int day, int hour, int min, int sec)
{
    /* Julian Day Number calculation */
    int a = (14 - mon) / 12;
    int y = year + 4800 - a;
    int m = mon + 12 * a - 3;

    uint32_t jdn = (uint32_t)day + (153 * m + 2) / 5 + 365 * y + y / 4 - y / 100 + y / 400 - 32045;
    uint32_t unix_epoch_jdn = 2440588; /* Jan 1, 1970 */

    return (jdn - unix_epoch_jdn) * 86400 + (uint32_t)hour * 3600 + (uint32_t)min * 60 + (uint32_t)sec;
}

static int HttpGetTime(const char *host, uint32_t *unix_sec)
{
    int sock;
    struct sockaddr_in dest;
    char request[128];
    char response[512];
    int ret, total = 0;

    /* DNS resolve */
    struct hostent *he = lwip_gethostbyname(host);
    if (he == NULL) {
        printf("[HTTP] DNS resolve failed for %s\n", host);
        return -1;
    }

    /* Create TCP socket */
    sock = lwip_socket(AF_INET, SOCK_STREAM, 0);
    if (sock < 0) {
        printf("[HTTP] socket create failed\n");
        return -1;
    }

    /* Set timeout */
    struct timeval timeout;
    timeout.tv_sec = HTTP_TIME_TIMEOUT_MS / 1000;
    timeout.tv_usec = 0;
    lwip_setsockopt(sock, SOL_SOCKET, SO_RCVTIMEO, &timeout, sizeof(timeout));
    lwip_setsockopt(sock, SOL_SOCKET, SO_SNDTIMEO, &timeout, sizeof(timeout));

    /* Connect */
    memset(&dest, 0, sizeof(dest));
    dest.sin_family = AF_INET;
    dest.sin_port = PP_HTONS(HTTP_TIME_PORT);
    dest.sin_addr = *(struct in_addr *)he->h_addr;

    if (lwip_connect(sock, (struct sockaddr *)&dest, sizeof(dest)) != 0) {
        printf("[HTTP] connect to %s failed\n", host);
        lwip_close(sock);
        return -1;
    }

    /* Send HTTP HEAD request */
    snprintf(request, sizeof(request),
             "HEAD / HTTP/1.1\r\nHost: %s\r\nConnection: close\r\n\r\n",
             host);
    ret = lwip_send(sock, request, strlen(request), 0);
    if (ret < 0) {
        printf("[HTTP] send failed\n");
        lwip_close(sock);
        return -1;
    }

    /* Receive response (only need headers) */
    while (total < (int)sizeof(response) - 1) {
        ret = lwip_recv(sock, response + total, sizeof(response) - 1 - total, 0);
        if (ret <= 0) break;
        total += ret;
        if (strstr(response, "\r\n\r\n") != NULL) break;
    }
    response[total] = '\0';
    lwip_close(sock);

    /* Parse Date header: "Date: Wed, 10 Jun 2026 11:10:00 GMT" */
    char *date_start = strstr(response, "Date: ");
    if (date_start == NULL) {
        printf("[HTTP] No Date header in response\n");
        return -1;
    }
    date_start += 6; /* skip "Date: " */

    /* Skip day-of-week: "Wed, " */
    char *p = strchr(date_start, ',');
    if (p == NULL) {
        printf("[HTTP] Invalid Date format\n");
        return -1;
    }
    p += 2; /* skip ", " */

    /* Parse: DD Mon YYYY HH:MM:SS */
    int day, year, hour, min, sec;
    char month[4] = {0};
    if (sscanf(p, "%d %3s %d %d:%d:%d", &day, month, &year, &hour, &min, &sec) != 6) {
        printf("[HTTP] Failed to parse Date\n");
        return -1;
    }

    /* Month name to number */
    static const char *months[] = {
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    };
    int mon = 0;
    for (int i = 0; i < 12; i++) {
        if (memcmp(month, months[i], 3) == 0) {
            mon = i + 1;
            break;
        }
    }
    if (mon == 0) {
        printf("[HTTP] Unknown month: %s\n", month);
        return -1;
    }

    /* Convert to Unix timestamp (UTC) */
    *unix_sec = DateToUnix(year, mon, day, hour, min, sec);
    printf("[HTTP] Parsed: %04d-%02d-%02d %02d:%02d:%02d UTC\n", year, mon, day, hour, min, sec);
    return 0;
}

static int SyncHttpTime(void)
{
    uint32_t unix_sec = 0;

    printf("[HTTP] Syncing time via %s:%d\n", HTTP_TIME_HOST, HTTP_TIME_PORT);
    if (HttpGetTime(HTTP_TIME_HOST, &unix_sec) != 0) {
        printf("[HTTP] time sync failed\n");
        return -1;
    }

    printf("[HTTP] Sync OK\n");

    /* Calculate offset: current_time = osKernelGetTickCount()/1000 + g_time_offset */
    uint32_t uptime_sec = osKernelGetTickCount() / 1000;
    g_time_offset = (int64_t)unix_sec - (int64_t)uptime_sec;

    /* Print synced time (UTC+8) */
    {
        time_t now = (time_t)unix_sec + TIMEZONE_OFFSET_SEC;
        struct tm *t = gmtime(&now);
        if (t != NULL) {
            printf("[HTTP] Time(UTC+8): %04d-%02d-%02d %02d:%02d:%02d\n",
                   t->tm_year + 1900, t->tm_mon + 1, t->tm_mday,
                   t->tm_hour, t->tm_min, t->tm_sec);
        }
    }
    return 0;
}

/* ============================================
 * Get current time string (HH:MM:SS, UTC+8)
 * Uses NTP offset + system tick
 * ============================================ */
static void GetTimeStr(char *buf, int buf_len)
{
    uint32_t uptime_sec = osKernelGetTickCount() / 1000;
    time_t local_sec = (time_t)((int64_t)uptime_sec + g_time_offset) + TIMEZONE_OFFSET_SEC;
    struct tm *t = gmtime(&local_sec);

    if (t != NULL) {
        snprintf(buf, buf_len, "%02d:%02d:%02d",
                 t->tm_hour, t->tm_min, t->tm_sec);
    } else {
        snprintf(buf, buf_len, "00:00:00");
    }
}

/* ============================================
 * Checkin sensor callback - format JSON with temp + humidity
 * Continuous: returns data on every call.
 * ============================================ */
static int CheckinTempReadCallback(char *buf, int buf_len)
{
    char time_str[16];
    char temp_str[8];
    char humi_str[8];
    float temperature = 0.0f;
    float humidity = 0.0f;

    GetTimeStr(time_str, sizeof(time_str));

    /* Read SHT30 temperature and humidity */
    if (SHT30_ReadData(&temperature, &humidity) == 0) {
        snprintf(temp_str, sizeof(temp_str), "%.1f", temperature);
        snprintf(humi_str, sizeof(humi_str), "%.1f", humidity);
    } else {
        snprintf(temp_str, sizeof(temp_str), "N/A");
        snprintf(humi_str, sizeof(humi_str), "N/A");
    }

    return snprintf(buf, buf_len,
                    "{\"id\":\"%s\",\"name\":\"%s\",\"time\":\"%s\",\"temp\":\"%s\",\"humi\":\"%s\"}",
                    BOX_NUM, STUDENT_NAME, time_str, temp_str, humi_str);
}

/* ============================================
 * Checkin task (Step4: WiFi + HTTP + SHT30 + MQTT)
 * ============================================ */
static void CheckinTempTask(void *arg)
{
    (void)arg;

    printf("========================================\r\n");
    printf("  Checkin System - Step4: MQTT+HTTP+Temp\r\n");
    printf("========================================\r\n");

    /* Step1: WiFi connect (from wifi_connect.c) */
    if (WifiConnect() != 0) {
        printf("[Checkin] WiFi connect failed! Stop.\r\n");
        return;
    }

    /* Step2: HTTP time sync */
    if (SyncHttpTime() != 0) {
        printf("[Checkin] WARNING: HTTP time sync failed!\n");
    }

    /* Step3: SHT30 init */
    printf("[Checkin] Initializing SHT30...\n");
    SHT30_GPIO_Init();
    if (SHT30_Init() != 0) {
        printf("[Checkin] WARNING: SHT30 init failed! Temp will be N/A.\n");
    } else {
        /* Test read */
        float temp = 0.0f, humi = 0.0f;
        if (SHT30_ReadData(&temp, &humi) == 0) {
            printf("[Checkin] SHT30 OK: temp=%.1fC, humi=%.1f%%\n", temp, humi);
        }
    }

    /* Step4: MQTT publish (continuous, QoS1, every 5s) */
    MQTT_RegisterSensor(MQTT_TOPIC, 5000, CheckinTempReadCallback, 1);

    /* Use box number as part of client ID to avoid classroom conflicts */
    char client_id[32];
    snprintf(client_id, sizeof(client_id), "hi3861-%s", BOX_NUM);

    MQTT_SetConfig(MQTT_BROKER, MQTT_PORT,
                   client_id,
                   MQTT_USERNAME, MQTT_PASSWORD,
                   NULL);

    printf("[Checkin] Starting MQTT...\n");
    MQTT_Start();
}

/* ============================================
 * System entry
 * ============================================ */
static void CheckinTempEntry(void)
{
    osThreadAttr_t attr = {0};

    attr.name = "CheckinTempTask";
    attr.attr_bits = 0U;
    attr.cb_mem = NULL;
    attr.cb_size = 0U;
    attr.stack_mem = NULL;
    attr.stack_size = 8192;
    attr.priority = 30;

    if (osThreadNew((osThreadFunc_t)CheckinTempTask, NULL, &attr) == NULL) {
        printf("[Checkin] Failed to create CheckinTempTask!\n");
    }
}

/* Auto run on system boot */
SYS_RUN(CheckinTempEntry);
