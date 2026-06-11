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

const messages = [];

const server = app.listen(PORT, () => {
  console.log(`Web服务启动成功，访问地址: http://localhost:${PORT}`);
});

const wss = new WebSocket.Server({ server });

wss.on('connection', (ws) => {
  console.log('WebSocket客户端已连接');
  ws.send(JSON.stringify({ type: 'history', data: messages }));
  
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
  const newMessage = {
    topic,
    payload: msgStr,
    timestamp,
    id: Date.now()
  };
  
  messages.push(newMessage);
  if (messages.length > 1000) {
    messages.shift();
  }
  
  console.log(`[${timestamp}] 收到消息: ${msgStr}`);
  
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
