# 试验箱签到系统

基于 Node.js + Vue.js 开发的 MQTT 消息接收与 Web 展示系统，用于接收 Hi3861 设备发送的温湿度签到数据。

## 功能特性

- **MQTT 消息接收**：连接 EMQX 服务器，订阅指定主题接收消息
- **实时数据展示**：通过 WebSocket 实现消息实时推送
- **双页面展示**：
  - 原始消息页：显示原始 JSON 格式消息
  - 解析数据页：以表格形式展示解析后的数据，支持按试验箱号码和姓名筛选
- **连接控制**：支持手动断开/恢复 WebSocket 连接
- **历史消息管理**：支持一键清除历史消息
- **莫兰迪色系 UI**：优雅低调的配色方案，良好的视觉体验

## 技术栈

- **服务端**：Node.js + Express
- **前端**：Vue.js 3 + Vue Router 4
- **MQTT**：mqtt.js 客户端库
- **WebSocket**：ws 库
- **UI**：原生 CSS（莫兰迪色系）

## 项目结构

```
ruanjianbei/
├── package.json          # Node.js 项目配置
├── server.js             # 服务端核心逻辑
├── README.md             # 项目说明文档
├── public/               # 前端静态资源
│   ├── index.html        # 入口 HTML
│   ├── main.js           # Vue 应用入口
│   ├── style.css         # 全局样式（莫兰迪色系）
│   └── components/       # Vue 组件（已合并到 main.js）
└── hi3861/               # Hi3861 端代码
    ├── checkin_temp_app.c   # 主应用逻辑
    ├── mqtt_connect.c       # MQTT 连接模块
    ├── sht30_driver.c       # SHT30 传感器驱动
    └── BUILD.gn             # 构建配置（Step4）
```

## 安装与运行

### 1. 安装依赖

```bash
npm install
```

### 2. 启动服务

```bash
npm start
```

服务启动后，访问以下地址：
- 原始消息页：http://localhost:3000/
- 解析数据页：http://localhost:3000/parsed

## MQTT 配置

在 `server.js` 中配置 MQTT 连接参数：

```javascript
const MQTT_HOST = '10.42.76.240';
const MQTT_PORT = 1883;
const MQTT_USER = 'lgd';
const MQTT_PASS = '12345678';
const MQTT_TOPIC = 'class/iot26/checkin';
```

## 数据格式

Hi3861 设备发送的 JSON 数据格式：

```json
{
    "id": "05",
    "name": "张三",
    "time": "14:35:22",
    "temp": "25.5",
    "humi": "53.0"
}
```

| 字段 | 说明 |
|------|------|
| id | 试验箱号码 |
| name | 用户姓名 |
| time | 当前时间（HH:MM:SS） |
| temp | 温度（1位小数） |
| humi | 湿度（1位小数） |

## 使用说明

### 原始消息页

1. 页面显示实时接收的原始 MQTT 消息
2. 显示消息主题和接收时间戳
3. 点击"🔌 断开连接"可停止接收消息
4. 点击"🔗 恢复连接"可重新建立连接
5. 点击"🗑️ 一键清除历史消息"可清空所有消息

### 解析数据页

1. 页面以表格形式展示解析后的数据
2. 温度超过 30℃ 会标红显示
3. 在筛选框中输入试验箱号码或姓名可实时筛选数据
4. 连接控制和清除功能与原始消息页相同

## Hi3861 端代码说明

### 核心源文件

1. **checkin_temp_app.c**：主任务逻辑，定时采集温湿度并发送到 MQTT 服务器
2. **mqtt_connect.c**：MQTT 连接封装，处理连接、发布、订阅等操作
3. **sht30_driver.c**：SHT30 温湿度传感器驱动，通过 I2C 读取数据
4. **BUILD.gn**：构建配置文件，启用 Step4 编译选项

### 编译配置

在 `BUILD.gn` 中启用 Step4：

```gn
lite_component("step4_checkin_temp") {
  features = [
    ":checkin_temp",
  ]
}
```

### 设备配置

在 `checkin_temp_app.c` 中配置设备信息：

```c
#define DEVICE_ID      "05"      // 试验箱号码
#define USER_NAME      "张三"    // 用户姓名
```

## 注意事项

1. 确保 EMQX 服务器地址和端口可访问
2. 消息仅存储在内存中，服务重启后消息会丢失
3. WebSocket 连接断开后需手动点击"恢复连接"重新连接
4. 前端使用 CDN 引入 Vue.js，无需本地构建

## 许可证

MIT License
