# OpenHarmony Hi3861 物联网项目

本项目基于 **OpenHarmony LiteOS** + **Hi3861** 开发板，包含两个独立的 IoT 应用：

1. **Checkin 考勤系统** (`checkin`) —— MQTT 考勤上报，支持 HTTP 时间同步与 SHT30 温度采集
2. **Smart Light 智能照明** (`smart_light`) —— PIR 人体感应 + 光敏传感器控制 RGB LED，支持 MQTT 远程控制

---

## 目录结构

```
device/board/hi/hi3861/app/
├── BUILD.gn                  # 顶层编译配置，切换编译目标
├── checkin/
│   ├── BUILD.gn              # checkin 模块编译配置
│   ├── checkin_app.c         # Step3: 基础考勤（WiFi + HTTP + MQTT）
│   ├── checkin_temp_app.c    # Step4: 带温度考勤（WiFi + HTTP + SHT30 + MQTT）
│   ├── mqtt_connect.c/h      # MQTT 客户端封装（Paho MQTT，单线程 Yield 模式）
│   ├── sht30_driver.c/h      # SHT30 温湿度传感器 I2C 驱动
│   └── wifi_connect.c/h      # WiFi STA 连接 + DHCP 获取 IP
└── smart_light/
    ├── BUILD.gn              # smart_light 模块编译配置
    └── smart_light.c         # 智能照明主程序（传感器控制 + MQTT 通信）
```

---

## 1. Checkin 考勤系统

### 功能说明

- **WiFi 连接**：自动连接指定 AP（`openHarmony` / `12345678`），通过 DHCP 获取 IP。
- **HTTP 时间同步**：向 `www.baidu.com` 发送 HTTP HEAD 请求，解析 `Date` 头部获取 UTC 时间，转换为北京时间（UTC+8）。
- **SHT30 温度采集**（`checkin_temp_app.c`）：通过 I2C 读取 SHT30 传感器，获取环境温度和湿度。
- **MQTT 上报**：以 JSON 格式定时发布考勤数据到 EMQX broker。

### JSON 数据格式

**基础考勤 (`checkin_app.c`)**：
```json
{"id":"01","name":"ZhangSan","time":"14:35:22"}
```

**带温度考勤 (`checkin_temp_app.c`)**：
```json
{"id":"08","name":"Dem","time":"14:35:22","temp":"25.5"}
```

### 关键配置（`checkin_temp_app.c`）

| 宏定义 | 默认值 | 说明 |
|:--------|:--------|:------|
| `BOX_NUM` | `"08"` | 实验箱编号 |
| `STUDENT_NAME` | `"Dem"` | 学生姓名 |
| `MQTT_BROKER` | `"10.42.76.240"` | MQTT 服务器地址 |
| `MQTT_PORT` | `1883` | MQTT 端口 |
| `MQTT_USERNAME` | `"dem"` | 发布用户名 |
| `MQTT_PASSWORD` | `"123456"` | 密码 |
| `MQTT_TOPIC` | `"class/iot26/checkin"` | 发布主题 |

### MQTT 模块设计 (`mqtt_connect.c`)

- **单线程模式**：Hi3861 内存有限，无法创建额外线程运行 `MQTTStartTask`，改为在主循环中调用 `MQTTYield()` 处理接收和保活。
- **自动重连**：网络断开时自动重连并恢复订阅。
- **传感器注册**：支持注册多个传感器，按指定间隔自动采集并发布。
- **命令接收**：支持注册命令处理器，通过订阅主题接收 JSON 指令并分发。

### SHT30 驱动 (`sht30_driver.c`)

- 使用 **I2C0**（GPIO13 SDA / GPIO14 SCL），波特率 40kHz。
- 单点触发测量，含 CRC 校验。
- 如果读取失败，温度字段显示为 `N/A`，不影响 MQTT 连接。

### 编译切换

编辑 `app/BUILD.gn`：
```gn
features = [
    "checkin",
]
```

---

## 2. Smart Light 智能照明模块

### 硬件接口

| 功能 | 接口 | 引脚 |
|------|------|------|
| PIR 人体红外传感器 | ADC3 | GPIO7 |
| GL5537 光敏电阻 | ADC4 | GPIO9 |
| RGB 红灯（NPN驱动） | PWM1 | GPIO10 |
| RGB 绿灯（NPN驱动） | PWM2 | GPIO11 |
| RGB 蓝灯（NPN驱动） | PWM3 | GPIO12 |

- **模块型号**：HiSpark_WiFi_IoT_DCL_VER.A
- **LED 驱动方式**：NPN 三极管驱动，PWM 高电平 → 三极管导通 → LED 亮，低电平灭
- **共阳极接法**：所有 LED 阳极共接 VCC，阴极分别经三极管到 PWM

### 控制逻辑

```
┌─────────────────────────────────────────────────────────────┐
│  环境光暗 (ADC4 > 1800) + 有人经过 (ADC3 > 1800)            │
│                ↓                                            │
│         RGB LED 点亮（PWM 调光）                            │
│                ↓                                            │
│  无人 或 环境变亮 → 延时关闭（默认 10 秒）                   │
│                ↓                                            │
│  延时内再次检测到人体 → 计时重置，灯保持亮                    │
└─────────────────────────────────────────────────────────────┘
```

### 配置参数

| 宏定义 | 默认值 | 说明 |
|:--------|:--------|:------|
| `ADC_TRIGGER_THRESHOLD` | `1800` | ADC 检测阈值（>1800 判定有人/暗） |
| `SAMPLE_INTERVAL_MS` | `100` | 传感器采样间隔（100ms） |
| `DEFAULT_DELAY_SEC` | `10` | 默认延时关灯秒数 |
| `PWM_FREQ` | `1000` | PWM 固定频率（Hz） |
| 默认 RGB | `{1000, 1000, 1000}` | 全白（R=G=B=1000） |

### MQTT 通信配置

| 参数 | 值 | 说明 |
|------|-----|------|
| Broker 地址 | `10.42.76.240` | EMQX 服务器 |
| Broker 端口 | `1883` | TCP 端口 |
| 用户名 | `lgd` | 认证用户名 |
| 密码 | `123456` | 认证密码 |
| Client ID | `smart-light-hi3861` | 设备标识 |
| 上报主题 | `class/iot26/checkin` | 每 5 秒发布一次状态 |
| 命令主题 | `class/iot26/cmd` | 订阅接收远程指令 |

### 状态上报 JSON 格式

设备每 5 秒自动发布到 `class/iot26/checkin`：
```json
{"pir":"NO","light":"BRIGHT","state":"OFF","r":1000,"g":1000,"b":1000,"delay":10}
```

| 字段 | 可选值 | 说明 |
|------|--------|------|
| `pir` | `"YES"` / `"NO"` | 是否检测到人体 |
| `light` | `"DARK"` / `"BRIGHT"` | 环境光照状态 |
| `state` | `"ON"` / `"OFF"` | LED 当前开关状态 |
| `r` `g` `b` | 0~1000 | 红/绿/蓝 PWM 亮度 |
| `delay` | 1~300 | 当前延时关灯秒数 |

### 远程命令

通过发布到 `class/iot26/cmd` 远程控制设备：

**调节 RGB 颜色：**
```json
{"cmd":"setrgb","value":"1000,0,0"}

```
（R=1000 全红, G=1000 全绿, B=1000 全蓝，组合任意颜色）

**修改关灯延时：**
```json
{"cmd":"setdelay","value":"15"}
```
（延时范围：1 ~ 300 秒）

### 程序架构

```
SYS_RUN(SmartLightEntry)
    │
    ├── SmartLightControlTask (4096 bytes)    ← 控制任务
    │   ├── RGBLedInit()                      PWM 初始化 + 引脚复用
    │   ├── 上电自检（RGB 亮 2 秒）             确认硬件正常
    │   └── while(1):
    │       ├── AdcRead PIR(ADC3) + Light(ADC4)
    │       ├── 判断条件 → TurnOnLight / 延时 TurnOff
    │       └── osDelay(100ms)
    │
    └── SmartLightMqttTask (8192 bytes)      ← MQTT 任务
        ├── WifiConnect()                     连接 WiFi
        ├── MQTT_RegisterSensor()             注册状态上报（5s 间隔）
        ├── MQTT_RegisterCmd("setrgb")        注册 RGB 命令
        ├── MQTT_RegisterCmd("setdelay")      注册延时命令
        └── MQTT_Start()                      启动 MQTT（阻塞）
```

### 远程控制接口（C API）

供外部模块调用：

```c
void SmartLight_SetRGB(int r, int g, int b);           // 设置 RGB 亮度 0~1000
void SmartLight_SetDelay(int sec);                      // 设置关灯延时 1~300
void SmartLight_GetStatus(int *is_on, int *r, int *g, int *b, int *delay_sec);
```

---

## 编译与烧录

```bash
# 1. 切换到 smart_light（编辑 app/BUILD.gn）
#    features = [ "smart_light" ]

# 2. 设置编译目标
hb set -p hi3861

# 3. 编译
hb build -f

# 4. 使用 HiBurn 或 VSCode 插件烧录
```

---

## 注意事项

1. **MQTT 内存问题**：Hi3861 内存非常紧张，使用 `MQTTYield` 单线程模式。
2. **PWM 驱动**：RGB LED 经 NPN 三极管驱动，高电平亮，duty 直接对应亮度。
3. **串口调试**：每 1 秒打印传感器状态，方便调试。
4. **开机自检**：上电后 RGB 灯会亮 2 秒，用于确认硬件接线正常。
5. **Topic 订阅**：客户端需订阅 `class/iot26/checkin` 才能收到设备上报。

---

## 作者

软件杯项目团队
