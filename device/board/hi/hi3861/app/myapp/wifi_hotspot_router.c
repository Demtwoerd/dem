#include <stdio.h>
#include <string.h>
#include <unistd.h>
#include <stdlib.h>
#include "ohos_init.h"
#include "ohos_types.h"
#include "hi_wifi_api.h"
#include "lwip/ip_addr.h"
#include "lwip/netifapi.h"

#define APP_INIT_VAP_NUM    2
#define APP_INIT_USR_NUM    2

/* ========== 配网热点配置（请根据实验要求修改） ========== */
#define AP_SSID             "103_dem"
#define AP_PASSWORD         "12345678"
#define AP_CHANNEL          1
#define AP_IP_1             192
#define AP_IP_2             168
#define AP_IP_3             4
#define AP_IP_4             1
/* ========== 目标路由器配置（实验指定） ========== */
#define TARGET_SSID         "openHarmony"
#define TARGET_PASSWORD     "12345678"

static struct netif *g_sta_netif = NULL;
static struct netif *g_ap_netif  = NULL;

/* 复位 netif 的 IP/网关/掩码 */
static void sta_reset_addr(struct netif *netif)
{
    ip4_addr_t gw;
    ip4_addr_t ipaddr;
    ip4_addr_t netmask;

    if (netif == NULL) {
        return;
    }
    IP4_ADDR(&gw, 0, 0, 0, 0);
    IP4_ADDR(&ipaddr, 0, 0, 0, 0);
    IP4_ADDR(&netmask, 0, 0, 0, 0);
    netifapi_netif_set_addr(netif, &ipaddr, &netmask, &gw);
}

/* WiFi 事件回调 */
static void wifi_event_cb(const hi_wifi_event *event)
{
    if (event == NULL) {
        return;
    }

    switch (event->event) {
        case HI_WIFI_EVT_SCAN_DONE:
            printf("[WiFi] STA scan done.\n");
            break;
        case HI_WIFI_EVT_CONNECTED:
            printf("[WiFi] STA connected to AP.\n");
            if (g_sta_netif != NULL) {
                netifapi_dhcp_start(g_sta_netif);
            }
            break;
        case HI_WIFI_EVT_DISCONNECTED:
            printf("[WiFi] STA disconnected.\n");
            if (g_sta_netif != NULL) {
                netifapi_dhcp_stop(g_sta_netif);
                sta_reset_addr(g_sta_netif);
            }
            break;
        case HI_WIFI_EVT_AP_START:
            printf("[WiFi] SoftAP started.\n");
            break;
        default:
            break;
    }
}

/* 阶段1：STA 扫描周边所有可见 WiFi 热点 */
static int stage1_sta_scan(void)
{
    int ret;
    char ifname[WIFI_IFNAME_MAX_SIZE + 1] = {0};
    int len = sizeof(ifname);
    unsigned int num = WIFI_SCAN_AP_LIMIT;

    printf("\n========== 阶段1：STA 扫描周边热点 ==========\n");

    ret = hi_wifi_sta_start(ifname, &len);
    if (ret != HISI_OK) {
        printf("hi_wifi_sta_start failed\n");
        return -1;
    }

    ret = hi_wifi_register_event_callback(wifi_event_cb);
    if (ret != HISI_OK) {
        printf("register wifi event callback failed\n");
    }

    g_sta_netif = netifapi_netif_find(ifname);
    if (g_sta_netif == NULL) {
        printf("get sta netif failed\n");
        return -1;
    }

    ret = hi_wifi_sta_scan();
    if (ret != HISI_OK) {
        printf("hi_wifi_sta_scan failed\n");
        return -1;
    }

    sleep(5); /* 等待扫描完成 */

    hi_wifi_ap_info *results = malloc(sizeof(hi_wifi_ap_info) * WIFI_SCAN_AP_LIMIT);
    if (results == NULL) {
        return -1;
    }

    ret = hi_wifi_sta_scan_results(results, &num);
    if (ret != HISI_OK) {
        free(results);
        return -1;
    }

    printf("扫描到 %u 个热点：\n", num);
    for (unsigned int i = 0; (i < num) && (i < WIFI_SCAN_AP_LIMIT); i++) {
        printf("  [%u] SSID: %s, 信道: %u, RSSI: %d\n",
               i, results[i].ssid, results[i].channel, results[i].rssi);
    }
    free(results);

    /* 扫描完成后暂时关闭 STA 模式 */
    printf("扫描完成，关闭 STA 模式...\n");
    hi_wifi_sta_stop();
    g_sta_netif = NULL;

    return 0;
}

/* 阶段2：启动 SoftAP 配网热点 */
static int stage2_start_softap(void)
{
    int ret;
    char ifname[WIFI_IFNAME_MAX_SIZE + 1] = {0};
    int len = sizeof(ifname);
    hi_wifi_softap_config conf = {0};
    ip4_addr_t gw;
    ip4_addr_t ipaddr;
    ip4_addr_t netmask;

    printf("\n========== 阶段2：启动 SoftAP 配网热点 ==========\n");

    ret = memcpy_s(conf.ssid, HI_WIFI_MAX_SSID_LEN + 1, AP_SSID, strlen(AP_SSID));
    if (ret != EOK) {
        return -1;
    }
    ret = memcpy_s(conf.key, HI_WIFI_AP_KEY_LEN + 1, AP_PASSWORD, strlen(AP_PASSWORD));
    if (ret != EOK) {
        return -1;
    }
    conf.channel_num = AP_CHANNEL;
    conf.authmode    = HI_WIFI_SECURITY_WPA2PSK;
    conf.pairwise    = HI_WIFI_PAIRWISE_AES;

    ret = hi_wifi_softap_start(&conf, ifname, &len);
    if (ret != HISI_OK) {
        printf("hi_wifi_softap_start failed\n");
        return -1;
    }

    g_ap_netif = netifapi_netif_find(ifname);
    if (g_ap_netif == NULL) {
        printf("get ap netif failed\n");
        return -1;
    }

    /* 设置 SoftAP 固定 IP：192.168.4.1 */
    IP4_ADDR(&ipaddr, AP_IP_1, AP_IP_2, AP_IP_3, AP_IP_4);
    IP4_ADDR(&gw,     AP_IP_1, AP_IP_2, AP_IP_3, AP_IP_4);
    IP4_ADDR(&netmask, 255, 255, 255, 0);
    netifapi_netif_set_addr(g_ap_netif, &ipaddr, &netmask, &gw);

    /* 启动 DHCP Server，为连接上来的手机分配 IP */
    netifapi_dhcps_start(g_ap_netif, 0, 0);

    printf("SoftAP 已启动：SSID=%s, 密码=%s\n", AP_SSID, AP_PASSWORD);
    printf("请手机连接该热点，浏览器访问 http://%d.%d.%d.%d 进行配网\n",
           AP_IP_1, AP_IP_2, AP_IP_3, AP_IP_4);
    printf("（提示：实际工程中此处应启动一个 Web Server，提供 WiFi 列表页面并接收手机提交的 SSID/密码）\n");

    return 0;
}

/* 阶段3：关闭 SoftAP，切换回 STA 模式连接目标路由器 */
static int stage3_connect_router(void)
{
    int ret;
    char ifname[WIFI_IFNAME_MAX_SIZE + 1] = {0};
    int len = sizeof(ifname);
    hi_wifi_assoc_request assoc_req = {0};
    ip4_addr_t zero;

    printf("\n========== 阶段3:连接目标路由器 ==========\n");

    /* 关闭 SoftAP 及 DHCP Server */
    if (g_ap_netif != NULL) {
        netifapi_dhcps_stop(g_ap_netif);
        IP4_ADDR(&zero, 0, 0, 0, 0);
        netifapi_netif_set_addr(g_ap_netif, &zero, &zero, &zero);
        g_ap_netif = NULL;
    }
    hi_wifi_softap_stop();

    ret = hi_wifi_sta_start(ifname, &len);
    if (ret != HISI_OK) {
        printf("hi_wifi_sta_start failed\n");
        return -1;
    }

    ret = hi_wifi_register_event_callback(wifi_event_cb);
    if (ret != HISI_OK) {
        printf("register wifi event callback failed\n");
    }

    g_sta_netif = netifapi_netif_find(ifname);
    if (g_sta_netif == NULL) {
        printf("get sta netif failed\n");
        return -1;
    }

    /* 配置目标路由器 SSID/密码 */
    ret = memcpy_s(assoc_req.ssid, HI_WIFI_MAX_SSID_LEN + 1, TARGET_SSID, strlen(TARGET_SSID));
    if (ret != EOK) {
        return -1;
    }
    ret = memcpy_s(assoc_req.key, HI_WIFI_MAX_KEY_LEN + 1, TARGET_PASSWORD, strlen(TARGET_PASSWORD));
    if (ret != EOK) {
        return -1;
    }
    assoc_req.auth = HI_WIFI_SECURITY_WPA2PSK;

    printf("正在连接目标路由器：SSID=%s, PASSWORD=%s\n", TARGET_SSID, TARGET_PASSWORD);
    ret = hi_wifi_sta_connect(&assoc_req);
    if (ret != HISI_OK) {
        printf("hi_wifi_sta_connect failed\n");
        return -1;
    }

    /* 等待关联成功并 DHCP 获取 IP */
    printf("等待连接和 DHCP 获取 IP...\n");
    sleep(10);

    if (g_sta_netif != NULL) {
        ip4_addr_t *ip = (ip4_addr_t *)&(g_sta_netif->ip_addr);
        if (ip->addr != 0) {
            printf("已获取 IP 地址：%s\n", ip4addr_ntoa(ip));
        } else {
            printf("暂未获取到 IP，请检查路由器状态\n");
        }
    }

    printf("（提示：联网成功后，可在此处启动 TCP/HTTP 服务，用于展示实时温湿度等业务数据）\n");

    return 0;
}

/* 主任务入口 */
static void HotspotRouterTask(void)
{
    /* 延迟 2 秒，确保系统 WiFi 驱动初始化完成 */
    sleep(2);

    printf("\n[MYAPP] WiFi Hotspot Router Task Started!\n");
    printf("===== 热点转路由联网试验开始 =====\n");

    if (stage1_sta_scan() != 0) {
        printf("STA 扫描失败\n");
        return;
    }

    if (stage2_start_softap() != 0) {
        printf("SoftAP 启动失败\n");
        return;
    }

    /* 
     * 实际项目中，应在此处启动一个轻量级 Web Server，
     * 等待手机连接 SoftAP 后通过网页提交目标 WiFi 的 SSID 和密码。
     * 为简化演示，这里用延时 30 秒模拟配网等待时间。
     */
    printf("\n等待配网中（30秒）...\n");
    sleep(30);

    if (stage3_connect_router() != 0) {
        printf("连接目标路由器失败\n");
        return;
    }

    printf("\n===== 热点转路由联网试验完成 =====\n");

    while (1) {
        sleep(1);
    }

    hi_wifi_deinit();
}

SYS_RUN(HotspotRouterTask);
