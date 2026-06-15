const express = require('express');
const mqtt = require('mqtt');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const PORT = 3000;

const MQTT_HOST = '10.42.76.240';
const MQTT_PORT = 1883;
const MQTT_USER = 'lgd2';
const MQTT_PASS = '123456';
const MQTT_TOPIC = 'class/iot26/checkin';

const HEARTBEAT_TIMEOUT = 15000; // 15 秒无消息判为离线
const HEARTBEAT_INTERVAL = 5000; // 每 5 秒检查一次

const messages = [];

// 设备在线状态表：记录每个模块最后收到消息的时间戳
const deviceStatus = {
  'temp-humidity': { online: false, lastMessageTime: 0 },
  'gas':           { online: false, lastMessageTime: 0 },
  'light':         { online: false, lastMessageTime: 0 },
  'door':          { online: false, lastMessageTime: 0 },
  'ac':            { online: false, lastMessageTime: 0 }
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

  // 根据字段特征识别（兼容原有格式）
  const keys = Object.keys(data).map(k => k.toLowerCase());

  // 温湿度：temperature / humidity / temp
  if (keys.some(k => ['temperature', 'humidity', 'temp'].includes(k))) {
    return 'temp-humidity';
  }
  // 可燃气体：adc / concentration / alarm
  if (keys.some(k => ['adc', 'concentration', 'alarm'].includes(k))) {
    return 'gas';
  }
  // 感应灯：light / brightness / motion / lux
  if (keys.some(k => ['light', 'brightness', 'motion', 'lux'].includes(k))) {
    return 'light';
  }
  // 门禁：lockstate / state / method / user
  if (keys.some(k => ['lockstate', 'method', 'user'].includes(k))) {
    return 'door';
  }
  // 空调：power / targettemp / mode / envtemp
  if (keys.some(k => ['power', 'targettemp', 'mode', 'envtemp'].includes(k))) {
    return 'ac';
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
  username: MQTT_USER,
  password: MQTT_PASS,
  connectTimeout: 10000
});

mqttClient.on('connect', () => {
  console.log('MQTT连接成功');
  mqttClient.subscribe(MQTT_TOPIC, (err) => {
    if (!err) {
      console.log(`已订阅主题: ${MQTT_TOPIC}`);
    }
  });
});

mqttClient.on('message', (topic, message) => {
  const msgStr = message.toString();
  const timestamp = new Date().toLocaleString('zh-CN');
  const now = Date.now();

  // 识别模块并更新在线状态
  const moduleId = identifyModule(msgStr);
  if (moduleId) {
    const wasOnline = deviceStatus[moduleId].online;
    deviceStatus[moduleId].online = true;
    deviceStatus[moduleId].lastMessageTime = now;
    // 如果从离线变为在线，立即推送状态
    if (!wasOnline) {
      broadcastDeviceStatus();
    }
  }

  const newMessage = {
    topic,
    payload: msgStr,
    timestamp,
    id: now,
    module: moduleId
  };

  messages.push(newMessage);
  if (messages.length > 1000) {
    messages.shift();
  }

  console.log(`[${timestamp}] 收到消息 [${moduleId || 'unknown'}]: ${msgStr}`);

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({ type: 'new', data: newMessage }));
    }
  });
});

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
