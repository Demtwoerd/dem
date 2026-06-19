const express = require('express');
const mqtt = require('mqtt');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const PORT = 3000;

const MQTT_HOST = '10.42.76.240';
const MQTT_PORT = 1883;
const MQTT_USER = 'lgd';
const MQTT_PASS = '123456';
const MQTT_TOPIC = 'class/iot26/checkin';
// 用于发送控制命令的用户（lgd2 有 publish door/access/event 权限）
const MQTT_PUBLISHER_USER = 'lgd2';
const MQTT_PUBLISHER_PASS = '123456';

// 给每个连接一个独立、稳定的 clientId，避免两个连接共用 username 时被 EMQX 互踢或会话冲突
const MQTT_CLIENT_ID_SUB = `node_sub_${MQTT_USER}_${Date.now()}`;
const MQTT_CLIENT_ID_PUB = `node_pub_${MQTT_PUBLISHER_USER}_${Date.now()}`;

const HEARTBEAT_TIMEOUT = 15000; // 15 秒无消息判为离线
const HEARTBEAT_INTERVAL = 5000; // 每 5 秒检查一次

const messages = [];

// 设备在线状态表：记录每个模块最后收到消息的时间戳
const deviceStatus = {
  'temp-humidity': { online: false, lastMessageTime: 0 },
  'gas':           { online: false, lastMessageTime: 0 },
  'light':         { online: false, lastMessageTime: 0 },
  'door':          { online: false, lastMessageTime: 0 },
  'ac':            { online: false, lastMessageTime: 0 },
  'oled':          { online: false, lastMessageTime: 0 }
};

// 根据 payload 字段识别消息属于哪个模块
function identifyModule(payload) {
  let data = null;
  try {
    data = JSON.parse(payload);
  } catch (e) {
    return null;
  }

  // 优先识别 payload 中的 module 字段
  if (data.module && deviceStatus[data.module]) {
    return data.module;
  }

  // 根据字段特征识别（兼容原有格式与硬件上报格式）
  const keys = Object.keys(data).map(k => k.toLowerCase());

  // 门禁：time/type/terminal/uid 或 lockstate/method/user（硬件主动上报到 class/iot26/checkin）
  //   示例：{"time":"08:55:01","type":"open","terminal":"NFC","uid":"0200A4040007D276000085010100"}
  //   关键：必须同时含 (type 或 uid 或 lockState 或 method 或 terminal)，避免与其他模块的 time 字段冲突
  if (keys.some(k => ['type', 'uid', 'lockstate', 'method', 'terminal', 'cardno'].includes(k))) {
    return 'door';
  }
  // 可燃气体：gas/level 或 adc/concentration/alarm
  if (keys.some(k => ['gas', 'level', 'adc', 'concentration', 'alarm'].includes(k))) {
    return 'gas';
  }
  // 感应灯：pir/light/state/r/g/b/delay 或 brightness/motion/lux
  if (keys.some(k => ['pir', 'r', 'g', 'b', 'brightness', 'motion', 'lux'].includes(k))) {
    return 'light';
  }
  // 温湿度：temp/humi 或 temperature/humidity
  if (keys.some(k => ['temperature', 'humidity', 'temp', 'humi'].includes(k))) {
    return 'temp-humidity';
  }
  // 空调：power/targettemp/mode/envtemp
  if (keys.some(k => ['power', 'targettemp', 'mode', 'envtemp'].includes(k))) {
    return 'ac';
  }
  // OLED 显示屏：含 page/screen 等显示相关字段（兜底：有 module: "oled" 已在上方优先识别）
  if (keys.some(k => ['page', 'screen', 'screenon', 'display'].includes(k))) {
    return 'oled';
  }

  return null;
}

// 推送在线状态给所有 WebSocket 客户端
function broadcastDeviceStatus() {
  const statusMsg = {
    type: 'status',
    timestamp: Date.now(),
    data: Object.keys(deviceStatus).reduce((acc, key) => {
      acc[key] = { online: deviceStatus[key].online };
      return acc;
    }, {})
  };
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(statusMsg));
    }
  });
}

const server = app.listen(PORT, () => {
  console.log(`Web服务启动成功，访问地址: http://localhost:${PORT}`);
});

const wss = new WebSocket.Server({ server });

wss.on('connection', (ws) => {
  console.log('WebSocket客户端已连接');
  ws.send(JSON.stringify({ type: 'history', data: messages }));
  // 连接建立时立即推送一次在线状态
  ws.send(JSON.stringify({
    type: 'status',
    timestamp: Date.now(),
    data: Object.keys(deviceStatus).reduce((acc, key) => {
      acc[key] = { online: deviceStatus[key].online };
      return acc;
    }, {})
  }));

  ws.on('message', (message) => {
    try {
      const msg = JSON.parse(message);
      if (msg.type === 'clear') {
        messages.length = 0;
        wss.clients.forEach((client) => {
          if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({ type: 'cleared' }));
          }
        });
      } else if (msg.type === 'door-control') {
        // 处理门禁远程控制命令 - 严格按图片格式：{"cmd": "open", "value": ""}
        const doorTopic = 'door/access/event';
        const doorPayload = `{"cmd": "${msg.cmd}", "value": ""}`;
        console.log(`[门禁控制] ┌─────────────────────────────────`);
        console.log(`[门禁控制] │ 前端请求: ${msg.cmd}`);
        console.log(`[门禁控制] │ 发布账号: ${MQTT_PUBLISHER_USER}`);
        console.log(`[门禁控制] │ 目标主题: ${doorTopic}`);
        console.log(`[门禁控制] │ 发送内容: ${doorPayload}`);
        console.log(`[门禁控制] │ QoS: 1`);
        console.log(`[门禁控制] └─────────────────────────────────`);
        mqttPublisher.publish(doorTopic, doorPayload, { qos: 1 }, (err) => {
          if (err) {
            console.error('[门禁控制] ❌ 发送失败:', err.message);
            ws.send(JSON.stringify({
              type: 'door-control-result',
              success: false,
              cmd: msg.cmd,
              message: '发送失败: ' + err.message
            }));
          } else {
            console.log('[门禁控制] ✅ publish 回调成功 (消息已提交给 EMQX)');
            ws.send(JSON.stringify({
              type: 'door-control-result',
              success: true,
              cmd: msg.cmd,
              message: msg.cmd === 'open' ? '远程开门命令已发送' : '远程关门命令已发送'
            }));
          }
        });
      } else if (msg.type === 'command') {
        // 通用设备控制命令：{ type: "command", module: "oled", action: "switchPage"/"turnOn"/"turnOff", page: "主菜单" }
        // - 按模块路由到对应的 MQTT 主题：
        //   * oled → device/oled/cmd
        const moduleName = msg.module;
        const action = msg.action;
        const moduleTopicMap = {
          'oled': 'device/oled/cmd'
        };
        const commandTopic = moduleTopicMap[moduleName];
        if (!commandTopic) {
          console.warn(`[命令] ⚠️ 未注册主题的模块: ${moduleName}（忽略）`);
          ws.send(JSON.stringify({
            type: 'command-result',
            success: false,
            module: moduleName,
            action: action,
            message: `模块未注册: ${moduleName}`
          }));
          return;
        }

        // 构造硬件端可识别的 payload
        const payloadObj = { module: moduleName, action: action };
        if (msg.page !== undefined) payloadObj.page = msg.page;
        if (msg.value !== undefined) payloadObj.value = msg.value;
        const payloadStr = JSON.stringify(payloadObj);

        console.log(`[命令] ┌─────────────────────────────────`);
        console.log(`[命令] │ 模块: ${moduleName} 动作: ${action} 页面: ${msg.page || '-'}`);
        console.log(`[命令] │ 发布账号: ${MQTT_PUBLISHER_USER}`);
        console.log(`[命令] │ 目标主题: ${commandTopic}`);
        console.log(`[命令] │ 发送内容: ${payloadStr}`);
        console.log(`[命令] │ QoS: 1`);
        console.log(`[命令] └─────────────────────────────────`);

        mqttPublisher.publish(commandTopic, payloadStr, { qos: 1 }, (err) => {
          if (err) {
            console.error(`[命令] ❌ ${moduleName}/${action} 发送失败:`, err.message);
            ws.send(JSON.stringify({
              type: 'command-result',
              success: false,
              module: moduleName,
              action: action,
              message: '发送失败: ' + err.message
            }));
          } else {
            console.log(`[命令] ✅ ${moduleName}/${action} 已提交到 EMQX`);
            ws.send(JSON.stringify({
              type: 'command-result',
              success: true,
              module: moduleName,
              action: action,
              message: `命令已发送 (${action})`
            }));
          }
        });
      } else if (msg.type === 'refresh') {
        // refresh: 客户端请求重新推送指定模块的历史消息（用于切页时刷新）
        const filterModule = msg.module;
        const history = messages.filter(m => filterModule ? m.module === filterModule : true);
        ws.send(JSON.stringify({ type: 'history', data: history }));
        console.log(`[刷新] ✅ 已推送 ${history.length} 条历史消息${filterModule ? '（模块: ' + filterModule + '）' : ''}`);
      }
    } catch (e) {
      console.error('消息解析失败:', e);
    }
  });

  ws.on('close', () => {
    console.log('WebSocket客户端已断开');
  });
});

const mqttClient = mqtt.connect(`mqtt://${MQTT_HOST}:${MQTT_PORT}`, {
  clientId: MQTT_CLIENT_ID_SUB,
  username: MQTT_USER,
  password: MQTT_PASS,
  clean: true,
  keepalive: 60,
  connectTimeout: 15000,
  reconnectPeriod: 3000
});

mqttClient.on('connect', (connack) => {
  console.log('[订阅端] ✅ 连接成功 用户=' + MQTT_USER + ' clientId=' + MQTT_CLIENT_ID_SUB + ' returnCode=' + (connack ? connack.returnCode : 'n/a'));
  console.log(`[订阅端] 地址=mqtt://${MQTT_HOST}:${MQTT_PORT}`);

  // lgd 权限：subscribe door/access/event + subscribe aircon/status/report
  const DOOR_CONTROL_TOPIC = 'door/access/event';
  mqttClient.subscribe(DOOR_CONTROL_TOPIC, { qos: 1 }, (err, granted) => {
    if (err) {
      console.error(`[订阅端] ❌ 订阅失败 主题=${DOOR_CONTROL_TOPIC}:`, err.message);
    } else {
      console.log(`[订阅端] ✅ 已订阅 主题=${DOOR_CONTROL_TOPIC}`);
    }
  });

  const AIRCON_TOPIC = 'aircon/status/report';
  mqttClient.subscribe(AIRCON_TOPIC, { qos: 1 }, (err, granted) => {
    if (err) {
      console.error(`[订阅端] ❌ 订阅失败 主题=${AIRCON_TOPIC}:`, err.message);
    } else {
      console.log(`[订阅端] ✅ 已订阅 主题=${AIRCON_TOPIC}`);
    }
  });
});

// === 第二个 MQTT 连接：专门用于发送控制命令 + 订阅硬件上报消息（使用 lgd2 用户，有更高权限） ===
const mqttPublisher = mqtt.connect(`mqtt://${MQTT_HOST}:${MQTT_PORT}`, {
  clientId: MQTT_CLIENT_ID_PUB,
  username: MQTT_PUBLISHER_USER,
  password: MQTT_PUBLISHER_PASS,
  clean: true,
  keepalive: 60,
  connectTimeout: 15000,
  reconnectPeriod: 3000
});

mqttPublisher.on('connect', (connack) => {
  console.log('[发布端/硬件订阅端] ✅ 连接成功 用户=' + MQTT_PUBLISHER_USER + ' clientId=' + MQTT_CLIENT_ID_PUB + ' returnCode=' + (connack ? connack.returnCode : 'n/a'));
  console.log(`[发布端/硬件订阅端] 地址=mqtt://${MQTT_HOST}:${MQTT_PORT}`);

  // 订阅硬件主动上报的主题（真正的开门/刷卡事件，主题=class/iot26/checkin）
  mqttPublisher.subscribe(MQTT_TOPIC, { qos: 1 }, (err, granted) => {
    if (err) {
      console.error(`[发布端/硬件订阅端] ❌ 订阅失败 主题=${MQTT_TOPIC}:`, err.message);
    } else {
      console.log(`[发布端/硬件订阅端] ✅ 已订阅硬件上报 主题=${MQTT_TOPIC}`);
    }
  });
});

mqttPublisher.on('error', (err) => {
  console.error('[发布端] ❌ 错误:', err.message);
});

mqttPublisher.on('close', () => {
  console.log('[发布端] ⚠️  连接已关闭');
});

mqttPublisher.on('reconnect', () => {
  console.log('[发布端] 🔄 正在重连...');
});

mqttPublisher.on('offline', () => {
  console.log('[发布端/硬件订阅端] 📴 已离线');
});

// 通用 MQTT 消息处理：两个连接收到的消息都经过这里统一解析 + 转发给前端
function handleMqttMessage(topic, message, sourceLabel) {
  const msgStr = message.toString();
  const timestamp = new Date().toLocaleString('zh-CN');
  const now = Date.now();

  // 原始消息日志
  console.log(`[消息] 📥 ${sourceLabel} 主题=${topic} 内容=${msgStr}`);

  // class/iot26/checkin 主题上有门禁刷卡、温湿度上报、气体等多种消息，
  // 必须按 payload 字段区分，不能硬路由成 door。
  // door/access/event 主题则明确是门禁控制命令/响应。
  let moduleId = null;
  if (topic === 'door/access/event') {
    moduleId = 'door';
  } else if (topic === 'aircon/status/report') {
    moduleId = 'ac';
  } else {
    // class/iot26/checkin 及其他主题，统一走字段级识别
    moduleId = identifyModule(msgStr);
  }

  if (moduleId) {
    const wasOnline = deviceStatus[moduleId].online;
    deviceStatus[moduleId].online = true;
    deviceStatus[moduleId].lastMessageTime = now;
    if (!wasOnline) broadcastDeviceStatus();
  }

  const newMessage = {
    topic,
    payload: msgStr,
    timestamp,
    id: now,
    module: moduleId
  };

  messages.push(newMessage);
  if (messages.length > 1000) messages.shift();

  console.log(`[${timestamp}] 收到消息 [${topic}] [${moduleId || 'unknown'}]: ${msgStr}`);

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({ type: 'new', data: newMessage }));
    }
  });
}

mqttClient.on('message', (topic, message) => handleMqttMessage(topic, message, '[订阅端]'));
mqttPublisher.on('message', (topic, message) => handleMqttMessage(topic, message, '[发布端/硬件订阅端]'));

mqttClient.on('error', (err) => {
  console.error('MQTT连接错误:', err);
});

mqttClient.on('reconnect', () => {
  console.log('MQTT正在重连...');
});

app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/messages', (req, res) => {
  res.json(messages);
});

app.delete('/api/messages', (req, res) => {
  messages.length = 0;
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({ type: 'cleared' }));
    }
  });
  res.json({ success: true });
});

// ⚠️ 调试接口：GET /api/debug/fake-checkin
// 用途：从服务端用 lgd2 身份向 class/iot26/checkin 主题发布一条仿真开门消息，
// 验证"Broker -> mqttPublisher -> handleMqttMessage -> WebSocket -> 前端"整条链路。
// 使用：浏览器直接访问 http://localhost:3000/api/debug/fake-checkin
app.get('/api/debug/fake-checkin', (req, res) => {
  const fakePayload = {
    time: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
    type: 'open',
    terminal: 'NFC',
    uid: '0200A4040007D276000085010100'
  };
  const content = JSON.stringify(fakePayload);
  console.log(`[调试] 🧪 向 ${MQTT_TOPIC} 发布仿真开门消息: ${content}`);
  mqttPublisher.publish(MQTT_TOPIC, content, { qos: 1 }, (err) => {
    if (err) {
      console.error(`[调试] ❌ publish 失败: ${err.message}`);
      res.status(500).json({ ok: false, error: err.message });
    } else {
      console.log(`[调试] ✅ publish 已提交到 EMQX`);
      res.json({
        ok: true,
        topic: MQTT_TOPIC,
        payload: fakePayload,
        hint: '请查看 server 控制台是否打印 "[消息] 📥 ..."，然后看前端首页是否出现了一条开门记录。'
      });
    }
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 心跳检测：定时检查各设备是否超时
setInterval(() => {
  const now = Date.now();
  let stateChanged = false;
  for (const moduleId in deviceStatus) {
    const device = deviceStatus[moduleId];
    // 从未收到过消息的设备不触发变化（保持 false）
    if (device.lastMessageTime === 0) continue;
    const isOnline = (now - device.lastMessageTime) < HEARTBEAT_TIMEOUT;
    if (device.online !== isOnline) {
      device.online = isOnline;
      stateChanged = true;
      console.log(`[心跳] 模块 ${moduleId} 状态变更为: ${isOnline ? '在线' : '离线'}`);
    }
  }
  if (stateChanged) {
    broadcastDeviceStatus();
  }
}, HEARTBEAT_INTERVAL);

console.log(`心跳检测已启动：超时 ${HEARTBEAT_TIMEOUT / 1000}秒，检测间隔 ${HEARTBEAT_INTERVAL / 1000}秒`);
