# OpenHarmony Hi3861 SHT30 温湿度传感器使用指南

## 概述

本文档介绍如何在 OpenHarmony Hi3861 开发板上使用 **SHT30 温湿度传感器**，结合 WiFi、HTTP 时间同步、MQTT 协议，将温湿度数据实时上报到 EMQX 服务器。

### 系统架构

```
WiFi连接 → HTTP时间同步 → SHT30初始化 → MQTT发布温湿度数据
```

### 硬件接线

| SHT30 引脚 | Hi3861 引脚 | 说明 |
|-----------|------------|------|
| VCC | 3.3V | 电源 |
| GND | GND | 地 |
| SDA | GPIO0 | I2C1 数据线 |
| SCL | GPIO1 | I2C1 时钟线 |

---

## 目录结构

```
app/checkin/
├── BUILD.gn              # GN 编译配置
├── checkin_temp_app.c    # 主程序入口（签到+温湿度上报）
├── mqtt_connect.c        # MQTT 连接管理框架
├── mqtt_connect.h        # MQTT 接口头文件
├── sht30_driver.c        # SHT30 传感器驱动
├── sht30_driver.h        # SHT30 驱动头文件
├── wifi_connect.c        # WiFi STA 连接模块
└── wifi_connect.h        # WiFi 接口头文件
```

---

## 一、SHT30 传感器驱动

### 1.1 驱动头文件 (`sht30_driver.h`)

```c
#ifndef SHT30_DRIVER_H
#define SHT30_DRIVER_H

void SHT30_GPIO_Init(void);   // 初始化 GPIO 和 I2C
int  SHT30_Init(void);        // 初始化 SHT30 传感器
int  SHT30_Reset(void);       // 软件复位
int  SHT30_ReadData(float *temp, float *humi);  // 读取温湿度

#endif
```

### 1.2 驱动实现 (`sht30_driver.c`)

#### GPIO 和 I2C 初始化

```c
void SHT30_GPIO_Init(void)
{
    hi_gpio_init();
    hi_io_set_func(HI_GPIO_IDX_0, HI_IO_FUNC_GPIO_0_I2C1_SDA);
    hi_io_set_func(HI_GPIO_IDX_1, HI_IO_FUNC_GPIO_1_I2C1_SCL);
    hi_i2c_init(IOT_I2C_IDX_1, 40000);  // 40kHz baudrate
}
```

**关键参数：**
- I2C 总线：I2C1
- SDA：GPIO0
- SCL：GPIO1
- SHT30 7位地址：0x44（8位地址：0x88）
- I2C 速率：40kHz

#### 初始化传感器（单次测量模式）

```c
int SHT30_Init(void)
{
    uint8_t send_data[2] = { 0x22, 0x36 };  // 单次测量，中等重复性
    hi_i2c_data i2c_data;
    i2c_data.send_buf = send_data;
    i2c_data.send_len = 2;
    i2c_data.receive_buf = NULL;
    i2c_data.receive_len = 0;
    return hi_i2c_write(IOT_I2C_IDX_1, SHT30_ADDR, &i2c_data);
}
```

#### 读取温湿度数据

```c
int SHT30_ReadData(float *temp, float *humi)
{
    uint8_t SHT3X_Data_Buffer[6];
    
    // 1. 触发单次测量
    uint8_t send_trigger[2] = { 0x22, 0x36 };
    hi_i2c_write(..., send_trigger, ...);
    
    // 2. 等待测量完成 (~15ms)
    osDelay(3);
    
    // 3. 读取 6 字节数据 (温度2B + CRC1B + 湿度2B + CRC1B)
    uint8_t send_cmd[2] = { 0xE0, 0x00 };
    hi_i2c_writeread(..., send_cmd, ..., SHT3X_Data_Buffer, 6);
    
    // 4. CRC 校验 + 数据转换
    // 温度: T[°C] = 175 * raw / 65535 - 45
    // 湿度: RH[%] = 100 * raw / 65535
    ...
}
```

**温度计算公式：** `T = 175 × raw / 65535 - 45`
**湿度计算公式：** `RH = 100 × raw / 65535`

### 1.3 使用流程

```c
// Step 1: 初始化硬件
SHT30_GPIO_Init();

// Step 2: 初始化传感器
if (SHT30_Init() != 0) {
    printf("SHT30 init failed!\n");
}

// Step 3: 读取数据
float temperature = 0.0f;
float humidity = 0.0f;
if (SHT30_ReadData(&temperature, &humidity) == 0) {
    printf("Temp: %.1f°C, Humi: %.1f%%\n", temperature, humidity);
}
```

---

## 二、WiFi 连接模块

### 2.1 接口

```c
#include "wifi_connect.h"
int WifiConnect(void);  // 连接WiFi并获取IP
```

### 2.2 配置

修改 `wifi_connect.c` 中的 WiFi 账号密码：

```c
#define STA_SSID     "openHarmony"   // WiFi名称
#define STA_PASSWORD "12345678"      // WiFi密码
```

---

## 三、MQTT 连接框架

### 3.1 接口说明 (`mqtt_connect.h`)

```c
// 设置 MQTT 连接参数（必须在 MQTT_Start 前调用）
void MQTT_SetConfig(const char *broker, int port,
                    const char *client_id,
                    const char *username,
                    const char *password,
                    const char *cmd_topic);

// 注册传感器数据上报（必须在 MQTT_Start 前调用）
// read_func: 回调函数，将传感器数据格式化为JSON写入buf
int MQTT_RegisterSensor(const char *topic, int interval_ms,
                        MqttSensorReadFunc read_func, int qos);

// 启动 MQTT 服务（阻塞，需在独立线程中调用）
int MQTT_Start(void);
```

### 3.2 回调函数类型

```c
typedef int (*MqttSensorReadFunc)(char *buf, int buf_len);
```

---

## 四、主程序实现

### 4.1 完整代码 (`checkin_temp_app.c`)

```c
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

/* 学生信息配置 */
#define BOX_NUM        "01"
#define STUDENT_NAME   "gxw"

/* MQTT 配置 */
#define MQTT_BROKER     "10.42.76.240"
#define MQTT_PORT       1883
#define MQTT_USERNAME   "lgd"
#define MQTT_PASSWORD   "123456"
#define MQTT_TOPIC      "class/iot26/checkin"

/* HTTP 时间同步配置 */
#define HTTP_TIME_HOST       "www.baidu.com"
#define HTTP_TIME_PORT       80
#define HTTP_TIME_TIMEOUT_MS 5000
#define TIMEZONE_OFFSET_SEC  (8 * 3600)  // UTC+8

static int64_t g_time_offset = 0;

// ... (HTTP时间同步、时间格式化等辅助函数，详见源文件)

/* 传感器数据回调：格式化温湿度JSON */
static int CheckinTempReadCallback(char *buf, int buf_len)
{
    char time_str[16], temp_str[8], humi_str[8];
    float temperature = 0.0f, humidity = 0.0f;

    GetTimeStr(time_str, sizeof(time_str));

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

/* 主任务 */
static void CheckinTempTask(void *arg)
{
    (void)arg;

    // Step 1: WiFi 连接
    if (WifiConnect() != 0) return;

    // Step 2: HTTP 时间同步
    SyncHttpTime();

    // Step 3: SHT30 初始化
    SHT30_GPIO_Init();
    SHT30_Init();

    // Step 4: 注册传感器并启动 MQTT
    MQTT_RegisterSensor(MQTT_TOPIC, 5000, CheckinTempReadCallback, 1);
    
    char client_id[32];
    snprintf(client_id, sizeof(client_id), "hi3861-%s", BOX_NUM);
    MQTT_SetConfig(MQTT_BROKER, MQTT_PORT,
                   client_id, MQTT_USERNAME, MQTT_PASSWORD, NULL);
    MQTT_Start();
}

/* 系统入口 */
static void CheckinTempEntry(void)
{
    osThreadAttr_t attr = {0};
    attr.name = "CheckinTempTask";
    attr.stack_size = 8192;
    attr.priority = 30;
    osThreadNew((osThreadFunc_t)CheckinTempTask, NULL, &attr);
}

SYS_RUN(CheckinTempEntry);  // 开机自动运行
```

### 4.2 上报数据格式

```json
{
    "id": "01",
    "name": "gxw",
    "time": "11:34:19",
    "temp": "26.6",
    "humi": "53.3"
}
```

| 字段 | 说明 | 示例 |
|------|------|------|
| id | 实验箱编号 | "01" |
| name | 学生姓名 | "gxw" |
| time | 北京时间 HH:MM:SS | "11:34:19" |
| temp | 温度 (°C) | "26.6" |
| humi | 湿度 (%RH) | "53.3" |

---

## 五、编译配置

### 5.1 BUILD.gn

```gn
static_library("checkin") {
    sources = [
        "wifi_connect.c",
        "checkin_temp_app.c",
        "sht30_driver.c",
        "mqtt_connect.c",
        "../../third_party/paho_mqtt/MQTTClient-C/src/liteOS/MQTTLiteOS.c",
        "../../third_party/paho_mqtt/MQTTClient-C/src/MQTTClient.c",
        "../../third_party/paho_mqtt/MQTTPacket/src/MQTTConnectClient.c",
        "../../third_party/paho_mqtt/MQTTPacket/src/MQTTConnectServer.c",
        "../../third_party/paho_mqtt/MQTTPacket/src/MQTTDeserializePublish.c",
        "../../third_party/paho_mqtt/MQTTPacket/src/MQTTFormat.c",
        "../../third_party/paho_mqtt/MQTTPacket/src/MQTTPacket.c",
        "../../third_party/paho_mqtt/MQTTPacket/src/MQTTSerializePublish.c",
        "../../third_party/paho_mqtt/MQTTPacket/src/MQTTSubscribeClient.c",
        "../../third_party/paho_mqtt/MQTTPacket/src/MQTTSubscribeServer.c",
        "../../third_party/paho_mqtt/MQTTPacket/src/MQTTUnsubscribeClient.c",
        "../../third_party/paho_mqtt/MQTTPacket/src/MQTTUnsubscribeServer.c",
    ]
    include_dirs = [
        "//utils/native/lite/include",
        "//kernel/liteos_m/kal/cmsis",
        "//device/soc/hisilicon/hi3861v100/sdk_liteos/include",
        "//third_party/lwip/src/include/lwip",
        "//third_party/lwip/src/include/lwip/apps",
        "//third_party/musl/porting/liteos_m_iccarm/kernel/include/netinet",
        "//foundation/communication/wifi_lite/interfaces/wifiservice",
        "//device/soc/hisilicon/hi3861v100/sdk_liteos/third_party/lwip_sack/include",
        "//base/iot_hardware/peripheral/interfaces/kits",
        "//device/board/hi/hi3861/iot_hardware_hals/include",
        "../../third_party/paho_mqtt/MQTTClient-C/src",
        "../../third_party/paho_mqtt/MQTTClient-C/src/liteOS",
        "../../third_party/paho_mqtt/MQTTPacket/src",
    ]
}
```

### 5.2 编译命令

```bash
# 在 Docker 容器中执行
hb set   # 选择 hi3861
hb build -f
```

---

## 六、运行效果

串口输出示例：

```
========================================
  Checkin System - Step4: MQTT+HTTP+Temp
========================================
[WiFi] Connected successfully!
[WiFi] SSID: openHarmony
[WiFi] IP: 192.168.3.156
[HTTP] Time(UTC+8): 2026-06-11 11:34:16
[Checkin] SHT30 OK: temp=26.7C, humi=53.3%
[MQTT] Sensor registered: topic=class/iot26/checkin, interval=5000ms, qos=1
[MQTT] Connected to broker successfully
[MQTT] Published to class/iot26/checkin: {"id":"01","name":"gxw","time":"11:34:19","temp":"26.6","humi":"53.3"}
```

---

## 七、常见问题

### 7.1 SHT30 初始化失败

- 检查 GPIO0/GPIO1 接线是否正确
- 确认 SHT30 供电为 3.3V
- 检查 I2C 地址是否正确（0x88）

### 7.2 MQTT 连接失败 (错误码 5)

- 错误码 5 = "Not Authorized"，用户名或密码错误
- 确认 MQTT broker 地址是否正确

### 7.3 内存不足 (OsMemAllocWithCheck)

- MQTT 任务栈设为 3072 字节
- 重连时确保释放旧 socket (`NetworkDisconnect`)
- 避免创建过多线程

### 7.4 MQTTStartTask 误报失败

- LiteOS 的 `osThreadNew` 成功时返回任务ID（非零指针），需判断是否为 NULL
- 已修复：`MQTTLiteOS.c` 中 `ThreadStart` 正确判断返回值

---

## 八、修改记录

| 日期 | 修改内容 |
|------|---------|
| 2026-06-11 | 初始版本：WiFi + HTTP + SHT30 + MQTT 温湿度上报 |
| 2026-06-11 | 修复 `osThreadNew` 返回值误判导致 MQTTStartTask 失败 |
| 2026-06-11 | MQTT 任务栈从 4096 降至 3072 以适配 Hi3861 内存 |
| 2026-06-11 | 添加 `MQTTStartTask` 失败时的 socket 清理 |
| 2026-06-11 | 数据格式增加湿度字段 (humi) |
| 2026-06-11 | 用户名改为 lgd，MQTT broker 改为 10.42.76.240 |
