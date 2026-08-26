/**
 * @file wifi_connect.c
 * @brief WiFi STA connect module
 *
 * Connect to configured AP, get IP via DHCP.
 *
 * - Define WIFI_STANDALONE to run as standalone app (Step2 only)
 * - Otherwise, WifiConnect() is called by checkin_app.c
 */

#include <stdio.h>
#include <string.h>
#include "cmsis_os2.h"
#include "hi_wifi_api.h"
#include "lwip/ip_addr.h"
#include "lwip/netifapi.h"
#include "wifi_connect.h"

#ifdef WIFI_STANDALONE
#include "ohos_init.h"
#endif

/* WiFi Config */
#define STA_SSID            "openHarmony"
#define STA_PASSWORD        "12345678"

static struct netif *g_lwip_netif = NULL;

/* Reset network address */
static void hi_sta_reset_addr(struct netif *pst_lwip_netif)
{
    ip4_addr_t st_gw;
    ip4_addr_t st_ipaddr;
    ip4_addr_t st_netmask;

    if (pst_lwip_netif == NULL) {
        printf("[WiFi] Reset addr failed: netif is NULL\r\n");
        return;
    }

    IP4_ADDR(&st_gw, 0, 0, 0, 0);
    IP4_ADDR(&st_ipaddr, 0, 0, 0, 0);
    IP4_ADDR(&st_netmask, 0, 0, 0, 0);
    netifapi_netif_set_addr(pst_lwip_netif, &st_ipaddr, &st_netmask, &st_gw);
}

/* WiFi event callback */
static void wifi_wpa_event_cb(const hi_wifi_event *hisi_event)
{
    if (hisi_event == NULL)
        return;

    switch (hisi_event->event) {
        case HI_WIFI_EVT_SCAN_DONE:
            printf("[WiFi] Scan done\n");
            break;
        case HI_WIFI_EVT_CONNECTED:
            printf("[WiFi] Connected\n");
            netifapi_dhcp_start(g_lwip_netif);
            break;
        case HI_WIFI_EVT_DISCONNECTED:
            printf("[WiFi] Disconnected\n");
            netifapi_dhcp_stop(g_lwip_netif);
            hi_sta_reset_addr(g_lwip_netif);
            break;
        case HI_WIFI_EVT_WPS_TIMEOUT:
            printf("[WiFi] WPS timeout\n");
            break;
        default:
            break;
    }
}

/* Connect to specified AP */
static int hi_wifi_start_connect(void)
{
    int ret;
    errno_t rc;
    hi_wifi_assoc_request assoc_req = {0};

    rc = memcpy_s(assoc_req.ssid, HI_WIFI_MAX_SSID_LEN + 1, STA_SSID, strlen(STA_SSID));
    if (rc != HISI_OK) {
        return -1;
    }

    assoc_req.auth = HI_WIFI_SECURITY_WPA2PSK;
    memcpy(assoc_req.key, STA_PASSWORD, strlen(STA_PASSWORD));

    ret = hi_wifi_sta_connect(&assoc_req);
    if (ret != HISI_OK) {
        return -1;
    }
    return 0;
}

/* Public API: WiFi connect + DHCP get IP */
int WifiConnect(void)
{
    int ret;
    char ifname[WIFI_IFNAME_MAX_SIZE + 1] = {0};
    int len = sizeof(ifname);

    printf("========================================\r\n");
    printf("  Checkin System - Step2: WiFi Connect\r\n");
    printf("========================================\r\n");

    /* Start STA mode */
    ret = hi_wifi_sta_start(ifname, &len);
    if (ret != HISI_OK) {
        printf("[WiFi] STA start failed! ret=%d\r\n", ret);
        return -1;
    }
    printf("[WiFi] STA mode started\r\n");

    /* Register event callback */
    ret = hi_wifi_register_event_callback(wifi_wpa_event_cb);
    if (ret != HISI_OK) {
        printf("[WiFi] Register callback failed!\n");
    }

    /* Get network interface */
    g_lwip_netif = netifapi_netif_find(ifname);
    if (g_lwip_netif == NULL) {
        printf("[WiFi] Get netif failed!\n");
        return -1;
    }

    /* Connect to WiFi */
    printf("[WiFi] Connecting to %s ...\r\n", STA_SSID);
    ret = hi_wifi_start_connect();
    if (ret != 0) {
        printf("[WiFi] WiFi connect failed!\r\n");
        return -1;
    }

    /* Wait for DHCP to get IP */
    int wait_count = 0;
    ip4_addr_t ipAddr, netMask, gateWay;
    while (wait_count < 100) {
        osDelay(200);
        wait_count++;

        if (wait_count % 10 == 0) {
            printf("[WiFi] Waiting for IP... (%d/100)\r\n", wait_count);
        }

        ret = netifapi_netif_get_addr(g_lwip_netif, &ipAddr, &netMask, &gateWay);
        if (ret == 0 && ipAddr.addr != 0) {
            break;
        }
    }

    ret = netifapi_netif_get_addr(g_lwip_netif, &ipAddr, &netMask, &gateWay);
    if (ret != 0 || ipAddr.addr == 0) {
        printf("[WiFi] Get IP failed!\r\n");
        return -1;
    }

    /* Print IP address */
    u32_t ip_val = ipAddr.addr;
    printf("========================================\r\n");
    printf("[WiFi] Connected successfully!\r\n");
    printf("[WiFi] SSID: %s\r\n", STA_SSID);
    printf("[WiFi] IP: %u.%u.%u.%u\r\n",
           (unsigned int)(ip_val >> 0) & 0xFF,
           (unsigned int)(ip_val >> 8) & 0xFF,
           (unsigned int)(ip_val >> 16) & 0xFF,
           (unsigned int)(ip_val >> 24) & 0xFF);
    printf("========================================\r\n");

    return 0;
}

/* ============================================
 * Standalone mode: auto-run WiFi connect on boot
 * Add cflags += [ "-DWIFI_STANDALONE" ] in BUILD.gn to enable
 * Also remove checkin_app.c and mqtt_connect.c from sources
 * ============================================ */
#ifdef WIFI_STANDALONE
static void WifiStandaloneEntry(void)
{
    osThreadAttr_t attr = {0};

    attr.name = "WifiTask";
    attr.attr_bits = 0U;
    attr.cb_mem = NULL;
    attr.cb_size = 0U;
    attr.stack_mem = NULL;
    attr.stack_size = 4096;
    attr.priority = 30;

    if (osThreadNew((osThreadFunc_t)WifiConnect, NULL, &attr) == NULL) {
        printf("[WiFi] Failed to create WifiTask!\n");
    }
}

SYS_RUN(WifiStandaloneEntry);
#endif
