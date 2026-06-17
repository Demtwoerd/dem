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

  // 根据字段特征识别（兼容原有格式与硬件上报格式）
  const keys = Object.keys(data).map(k => k.toLowerCase());

  // 门禁：time/type/terminal/uid 或 lockstate/method/user
  if (keys.some(k => ['time', 'type', 'terminal', 'uid', 'lockstate', 'method', 'user'].includes(k))) {
    // 防止与其他模块的 time 字段冲突：必须同时含 type 或 uid 才判定为门禁
    if (keys.some(k => ['type', 'uid', 'lockstate', 'method'].includes(k))) {
      return 'door';
    }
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
  connectTimeout: 10000,
  reconnectPeriod: 3000
});

mqttClient.on('connect', () => {
  console.log('[订阅端] ✅ 连接成功 用户=lgd');
  console.log(`[订阅端] 地址=mqtt://${MQTT_HOST}:${MQTT_PORT}`);
  // 只订阅门禁控制主题（其他主题无权限，不订阅避免被EMQX踢下线）
  const DOOR_CONTROL_TOPIC = 'door/access/event';
  mqttClient.subscribe(DOOR_CONTROL_TOPIC, { qos: 1 }, (err, granted) => {
    if (err) {
      console.error(`[订阅端] ❌ 订阅失败 主题=${DOOR_CONTROL_TOPIC}:`, err.message);
    } else {
      console.log(`[订阅端] ✅ 已订阅 主题=${DOOR_CONTROL_TOPIC}`);
    }
  });
});

mqttClient.on('error', (err) => {
  console.error('[订阅端] ❌ 错误:', err.message);
});

mqttClient.on('close', () => {
  console.log('[订阅端] ⚠️  连接已关闭');
});

mqttClient.on('reconnect', () => {
  console.log('[订阅端] 🔄 正在重连...');
});

mqttClient.on('offline', () => {
  console.log('[订阅端] 📴 已离线');
});

// === 第二个 MQTT 连接：专门用于发送控制命令（使用 lgd2 用户，有 publish door/access/event 权限） ===
const mqttPublisher = mqtt.connect(`mqtt://${MQTT_HOST}:${MQTT_PORT}`, {
  username: MQTT_PUBLISHER_USER,
  password: MQTT_PUBLISHER_PASS,
  connectTimeout: 10000,
  reconnectPeriod: 3000
});

mqttPublisher.on('connect', () => {
  console.log('[发布端] ✅ 连接成功 用户=lgd2');
  console.log(`[发布端] 地址=mqtt://${MQTT_HOST}:${MQTT_PORT}`);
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
  console.log('[发布端] 📴 已离线');
});

mqttClient.on('message', (topic, message) => {
  const msgStr = message.toString();
  const timestamp = new Date().toLocaleString('zh-CN');
  const now = Date.now();

  // 原始消息日志 — 收到的第一行日志
  console.log(`[消息] 📥 主题=${topic} 内容=${msgStr}`);

  // 根据主题优先识别模块（door/access/event 主题直接判定为门禁）
  let moduleId = null;
  if (topic === 'door/access/event') {
    moduleId = 'door';
  } else {
    moduleId = identifyModule(msgStr);
  }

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

  console.log(`[${timestamp}] 收到消息 [${topic}] [${moduleId || 'unknown'}]: ${msgStr}`);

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
