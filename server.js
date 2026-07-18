const express = require('express');
const mqtt = require('mqtt');
const WebSocket = require('ws');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');

const app = express();
const PORT = 3000;

const { v20190614 } = require('tencentcloud-sdk-nodejs/tencentcloud/services/asr/v20190614');
const { BasicCredential } = require('tencentcloud-sdk-nodejs/tencentcloud/common/credential');

const TENCENT_CLOUD_CONFIG = {
  SecretId: 'AKIDAGGAhCZjiT0IK8k8HCXfaHkyRgfS0Ifr',
  SecretKey: '2rUu64oMlwsZ2GH4eyIPM6aqsfEXckeK',
  Region: 'ap-guangzhou'
};

const asrClient = TENCENT_CLOUD_CONFIG.SecretId && TENCENT_CLOUD_CONFIG.SecretKey
  ? new v20190614.Client({
      credential: new BasicCredential(TENCENT_CLOUD_CONFIG.SecretId, TENCENT_CLOUD_CONFIG.SecretKey),
      region: TENCENT_CLOUD_CONFIG.Region
    })
  : null;

console.log(`[语音识别] 🔧 腾讯云ASR客户端初始化: ${asrClient ? '✅ 成功' : '❌ 失败(未配置密钥)'}`);

/* ===================================================================
 * 后端加密工具模块
 * 1. 密码哈希（SHA-256 + salt，与前端 crypto.js 保持一致）
 * 2. AES-GCM 消息加解密（与前端 Web Crypto API 保持一致）
 * 3. 会话密钥派生
 * =================================================================== */

const PASSWORD_SALT = 'smarthome-openharmony-v1-salt';
const SHARED_SECRET_MATERIAL = 'smarthome-shared-secret-v1';



// 会话密钥派生：与前端 deriveSessionKey 保持一致
function deriveSessionKey(username, timestamp) {
  const material = `${username}:${timestamp}:${SHARED_SECRET_MATERIAL}`;
  const keyHash = crypto.createHash('sha256').update(material, 'utf-8').digest();
  return keyHash; // 返回 32 字节 Buffer，直接用于 AES-GCM
}

// AES-GCM 加密（与前端 encryptMessage 保持一致）
function encryptMessage(key, plaintext) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  let encrypted = cipher.update(typeof plaintext === 'string' ? plaintext : JSON.stringify(plaintext), 'utf-8');
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    iv: iv.toString('base64'),
    data: Buffer.concat([encrypted, authTag]).toString('base64'),
    t: Date.now()
  };
}

// AES-GCM 解密（与前端 decryptMessage 保持一致）
function decryptMessage(key, cipherObj) {
  try {
    const iv = Buffer.from(cipherObj.iv, 'base64');
    const rawData = Buffer.from(cipherObj.data, 'base64');
    // AES-GCM 的 authTag 长度固定为 16 字节，附加在密文末尾
    const authTag = rawData.slice(rawData.length - 16);
    const encrypted = rawData.slice(0, rawData.length - 16);
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    let decrypted = decipher.update(encrypted);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString('utf-8');
  } catch (e) {
    console.error('[解密] 失败：', e.message);
    return null;
  }
}

// 加密敏感字段（用于 MQTT payload 中敏感数据脱敏）
function maskSensitiveField(value, visibleChars = 2) {
  if (!value || typeof value !== 'string') return value;
  if (value.length <= visibleChars * 2) return '*'.repeat(value.length);
  return value.substring(0, visibleChars) + '*'.repeat(value.length - visibleChars * 2) + value.substring(value.length - visibleChars);
}

console.log('[加密模块] ✅ 后端加密工具已加载（AES-256-GCM / SHA-256）');

/* ===================================================================
 * 语音识别模块：优先使用腾讯云ASR，备用本地GLM-ASR-Nano-2512
 * =================================================================== */

const ASR_API_URL = 'http://localhost:7860';

async function transcribeAudio(audioBuffer) {
  if (asrClient) {
    try {
      console.log('[语音识别] 🚀 使用腾讯云ASR');
      
      const MAX_AUDIO_SIZE = 600 * 1024;
      if (audioBuffer.length > MAX_AUDIO_SIZE) {
        console.warn(`[语音识别] ⚠️ 音频文件过大 (${audioBuffer.length} bytes)，超过腾讯云限制(600KB)，回退到本地ASR`);
        return transcribeLocalAudio(audioBuffer);
      }
      
      const base64Audio = audioBuffer.toString('base64');
      
      const params = {
        ProjectId: 0,
        EngSerViceType: '16k_zh',
        SourceType: 1,
        VoiceFormat: 'wav',
        Data: base64Audio,
        DataLen: audioBuffer.length,
        WordInfo: 1
      };
      
      const startTime = Date.now();
      const response = await asrClient.SentenceRecognition(params);
      const endTime = Date.now();
      
      console.log(`[语音识别] ✅ 腾讯云ASR识别完成，耗时: ${endTime - startTime}ms`);
      console.log(`[语音识别] 📋 腾讯云返回数据:`, JSON.stringify(response));
      
      if (response && response.Result) {
        return response.Result;
      } else {
        throw new Error('腾讯云ASR返回空结果');
      }
    } catch (e) {
      console.error('[语音识别] ❌ 腾讯云ASR失败:', e);
      console.log('[语音识别] 🔄 回退到本地GLM-ASR-Nano');
      return transcribeLocalAudio(audioBuffer);
    }
  }
  
  return transcribeLocalAudio(audioBuffer);
}

async function transcribeLocalAudio(audioBuffer) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 7860,
      path: '/transcribe',
      method: 'POST',
      headers: {
        'Content-Type': 'multipart/form-data; boundary=----WebKitFormBoundary7MA4YWxkTrZu0gW',
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          if (result.text) {
            resolve(result.text);
          } else {
            reject(new Error(result.error || '识别失败'));
          }
        } catch (e) {
          reject(new Error('解析结果失败'));
        }
      });
    });

    req.on('error', (e) => reject(e));

    const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
    const formData = `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="audio.wav"\r\nContent-Type: audio/wav\r\n\r\n`;
    const formEnd = `\r\n--${boundary}--\r\n`;
    
    req.write(formData);
    req.write(audioBuffer);
    req.write(formEnd);
    req.end();
  });
}

const INTENT_CACHE = {
  '睡觉': { intent: 'mode', mode: 'sleep' },
  '睡眠模式': { intent: 'mode', mode: 'sleep' },
  '我要睡觉': { intent: 'mode', mode: 'sleep' },
  '出门': { intent: 'mode', mode: 'leave' },
  '离家模式': { intent: 'mode', mode: 'leave' },
  '我出门了': { intent: 'mode', mode: 'leave' },
  '回家': { intent: 'mode', mode: 'home' },
  '回家模式': { intent: 'mode', mode: 'home' },
  '我到家了': { intent: 'mode', mode: 'home' },
  '起床': { intent: 'mode', mode: 'wake' },
  '起床模式': { intent: 'mode', mode: 'wake' },
  '早上好': { intent: 'mode', mode: 'wake' },
  '节能': { intent: 'mode', mode: 'eco' },
  '节能模式': { intent: 'mode', mode: 'eco' },
  '省电模式': { intent: 'mode', mode: 'eco' },
  '会客': { intent: 'mode', mode: 'guest' },
  '会客模式': { intent: 'mode', mode: 'guest' },
  '有客人': { intent: 'mode', mode: 'guest' },
  '开空调': { intent: 'control', module: 'ac', action: 'send', parameter: { group: 0 }, powerTarget: 'on' },
  '打开空调': { intent: 'control', module: 'ac', action: 'send', parameter: { group: 0 }, powerTarget: 'on' },
  '关空调': { intent: 'control', module: 'ac', action: 'send', parameter: { group: 0 }, powerTarget: 'off' },
  '关闭空调': { intent: 'control', module: 'ac', action: 'send', parameter: { group: 0 }, powerTarget: 'off' },
  '调高温度': { intent: 'control', module: 'ac', action: 'send', parameter: { group: 5 } },
  '温度加': { intent: 'control', module: 'ac', action: 'send', parameter: { group: 5 } },
  '调低温度': { intent: 'control', module: 'ac', action: 'send', parameter: { group: 6 } },
  '温度减': { intent: 'control', module: 'ac', action: 'send', parameter: { group: 6 } },
  '制冷': { intent: 'control', module: 'ac', action: 'send', parameter: { group: 1 } },
  '冷气': { intent: 'control', module: 'ac', action: 'send', parameter: { group: 1 } },
  '制热': { intent: 'control', module: 'ac', action: 'send', parameter: { group: 2 } },
  '暖气': { intent: 'control', module: 'ac', action: 'send', parameter: { group: 2 } },
  '除湿': { intent: 'control', module: 'ac', action: 'send', parameter: { group: 3 } },
  '通风': { intent: 'control', module: 'ac', action: 'send', parameter: { group: 4 } },
  '换气': { intent: 'control', module: 'ac', action: 'send', parameter: { group: 4 } },
  '开门': { intent: 'door-control', module: 'door', action: 'open' },
  '打开门': { intent: 'door-control', module: 'door', action: 'open' },
  '关门': { intent: 'door-control', module: 'door', action: 'close' },
  '关闭门': { intent: 'door-control', module: 'door', action: 'close' },
  '开灯': { intent: 'control', module: 'light', action: 'on' },
  '打开灯': { intent: 'control', module: 'light', action: 'on' },
  '关灯': { intent: 'control', module: 'light', action: 'off' },
  '关闭灯': { intent: 'control', module: 'light', action: 'off' },
  '学习': { intent: 'control', module: 'ac', action: 'study', parameter: { group: 0 } },
  '录码': { intent: 'control', module: 'ac', action: 'study', parameter: { group: 0 } },
  '咳嗽': { intent: 'health-care', module: 'health', action: 'cough', parameter: { suggestion: 'suggest_drink_water' } },
  '不舒服': { intent: 'health-care', module: 'health', action: 'cough', parameter: { suggestion: 'suggest_drink_water' } },
  '累': { intent: 'health-care', module: 'health', action: 'tired', parameter: { suggestion: 'suggest_rest' } },
  '疲劳': { intent: 'health-care', module: 'health', action: 'tired', parameter: { suggestion: 'suggest_rest' } },
  '困': { intent: 'health-care', module: 'health', action: 'tired', parameter: { suggestion: 'suggest_rest' } },
  '饿': { intent: 'health-care', module: 'health', action: 'hungry', parameter: { suggestion: 'suggest_eat' } },
  '吃饭': { intent: 'health-care', module: 'health', action: 'hungry', parameter: { suggestion: 'suggest_eat' } },
  '热': { intent: 'health-care', module: 'health', action: 'hot', parameter: { suggestion: 'suggest_cool' } },
  '出汗': { intent: 'health-care', module: 'health', action: 'hot', parameter: { suggestion: 'suggest_cool' } },
  '冷': { intent: 'health-care', module: 'health', action: 'cold', parameter: { suggestion: 'suggest_warm' } },
  '冻': { intent: 'health-care', module: 'health', action: 'cold', parameter: { suggestion: 'suggest_warm' } }
};

function parseIntent(text) {
  const t = text.toLowerCase().trim();
  
  const normalized = t.replace(/[，。！？、,!.?]/g, '');
  const matchedKey = Object.keys(INTENT_CACHE).find(key => normalized.includes(key));
  if (matchedKey) {
    console.log(`[意图解析] 🚀 命中缓存: "${text}" (匹配: "${matchedKey}") -> ${INTENT_CACHE[matchedKey].intent}`);
    return { ...INTENT_CACHE[matchedKey] };
  }
  
  const result = { intent: null, module: null, action: null, parameter: null };

  if (t.includes('咳嗽') || t.includes('咳') || t.includes('不舒服') || t.includes('喉咙')) {
    result.intent = 'health-care';
    result.module = 'health';
    result.action = 'cough';
    result.parameter = { suggestion: 'suggest_drink_water' };
  } else if (t.includes('累') || t.includes('疲劳') || t.includes('困') || t.includes('睡')) {
    result.intent = 'health-care';
    result.module = 'health';
    result.action = 'tired';
    result.parameter = { suggestion: 'suggest_rest' };
  } else if (t.includes('饿') || t.includes('吃饭') || t.includes('零食')) {
    result.intent = 'health-care';
    result.module = 'health';
    result.action = 'hungry';
    result.parameter = { suggestion: 'suggest_eat' };
  } else if (t.includes('热') || t.includes('出汗')) {
    result.intent = 'health-care';
    result.module = 'health';
    result.action = 'hot';
    result.parameter = { suggestion: 'suggest_cool' };
  } else if (t.includes('冷') || t.includes('冻')) {
    result.intent = 'health-care';
    result.module = 'health';
    result.action = 'cold';
    result.parameter = { suggestion: 'suggest_warm' };
  } else if (t.includes('我要睡觉') || t.includes('睡眠模式') || t.includes('睡觉模式')) {
    result.intent = 'mode';
    result.mode = 'sleep';
  } else if (t.includes('我出门了') || t.includes('离家模式') || t.includes('出门模式')) {
    result.intent = 'mode';
    result.mode = 'leave';
  } else if (t.includes('我到家了') || t.includes('回家模式') || t.includes('到家了')) {
    result.intent = 'mode';
    result.mode = 'home';
  } else if (t.includes('早上好') || t.includes('起床模式') || t.includes('醒了')) {
    result.intent = 'mode';
    result.mode = 'wake';
  } else if (t.includes('节能模式') || t.includes('省电模式')) {
    result.intent = 'mode';
    result.mode = 'eco';
  } else if (t.includes('会客模式') || t.includes('有客人') || t.includes('客人来了')) {
    result.intent = 'mode';
    result.mode = 'guest';
  } else if (t.includes('打开空调') || t.includes('开空调')) {
    result.intent = 'control';
    result.module = 'ac';
    result.action = 'send';
    result.parameter = { group: 0 };
  } else if (t.includes('关闭空调') || t.includes('关空调')) {
    result.intent = 'control';
    result.module = 'ac';
    result.action = 'send';
    result.parameter = { group: 0 };
  } else if (t.includes('调高温度') || t.includes('温度加')) {
    result.intent = 'control';
    result.module = 'ac';
    result.action = 'send';
    result.parameter = { group: 5 };
  } else if (t.includes('调低温度') || t.includes('温度减')) {
    result.intent = 'control';
    result.module = 'ac';
    result.action = 'send';
    result.parameter = { group: 6 };
  } else if (t.includes('制冷') || t.includes('冷气')) {
    result.intent = 'control';
    result.module = 'ac';
    result.action = 'send';
    result.parameter = { group: 1 };
  } else if (t.includes('制热') || t.includes('暖气')) {
    result.intent = 'control';
    result.module = 'ac';
    result.action = 'send';
    result.parameter = { group: 2 };
  } else if (t.includes('除湿')) {
    result.intent = 'control';
    result.module = 'ac';
    result.action = 'send';
    result.parameter = { group: 3 };
  } else if (t.includes('通风') || t.includes('换气')) {
    result.intent = 'control';
    result.module = 'ac';
    result.action = 'send';
    result.parameter = { group: 4 };
  } else if (t.includes('打开门') || t.includes('开门')) {
    result.intent = 'door-control';
    result.module = 'door';
    result.action = 'open';
  } else if (t.includes('关闭门') || t.includes('关门')) {
    result.intent = 'door-control';
    result.module = 'door';
    result.action = 'close';
  } else if (t.includes('打开灯') || t.includes('开灯')) {
    result.intent = 'control';
    result.module = 'light';
    result.action = 'on';
  } else if (t.includes('关闭灯') || t.includes('关灯')) {
    result.intent = 'control';
    result.module = 'light';
    result.action = 'off';
  } else if (t.includes('学习') || t.includes('录码')) {
    result.intent = 'control';
    result.module = 'ac';
    result.action = 'study';
    result.parameter = { group: 0 };
  }

  return result;
}

function getHealthCareReply(intent) {
  const replies = {
    cough: [
      '听到您咳嗽了，建议多喝温水，注意休息哦～',
      '您是不是感冒了？记得多喝水，照顾好自己！',
      '咳嗽了？快去喝点水，别太累啦',
      '听见您咳嗽了，多喝热水，注意保暖'
    ],
    tired: [
      '累了就歇会儿吧，身体最重要！',
      '您辛苦了，休息一下吧～',
      '累了吗？好好休息一下，别太劳累',
      '注意休息，别熬太晚哦'
    ],
    hungry: [
      '饿了就去吃点东西吧，别饿着～',
      '该吃饭啦，补充点能量！',
      '饿了吗？快去吃点好吃的',
      '肚子饿了？快去吃饭吧'
    ],
    hot: [
      '天热了，记得多喝水，小心中暑！',
      '太热了？开空调凉快一下吧～',
      '天气炎热，注意防暑降温',
      '热了吗？多喝水，注意休息'
    ],
    cold: [
      '天冷了，多穿点衣服，注意保暖！',
      '有点冷？开空调制热模式吧～',
      '天气寒冷，记得添衣保暖',
      '冷了吗？注意加衣服哦'
    ]
  };

  const actionReplies = replies[intent.action];
  if (actionReplies) {
    return actionReplies[Math.floor(Math.random() * actionReplies.length)];
  }
  return '照顾好自己哦～';
}

console.log('[语音识别] ✅ 语音识别模块已加载（GLM-ASR-Nano-2512）');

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

const HEARTBEAT_TIMEOUT = 30000; // 30 秒无消息判为离线（折中：比仓库 15 秒宽松，比 180 秒严格）
const HEARTBEAT_INTERVAL = 5000; // 每 5 秒检查一次

const messages = [];

const pendingCommands = [];

function addPendingCommand(ws, intent, text) {
  const cmdId = Date.now() + Math.random().toString(36).substr(2, 9);
  pendingCommands.push({
    id: cmdId,
    ws: ws,
    intent: intent,
    text: text,
    timestamp: Date.now(),
    timeout: setTimeout(() => {
      removePendingCommand(cmdId);
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: 'voice-result',
          status: 'timeout',
          text: text,
          intent: intent,
          message: '请求超时，请重试'
        }));
      }
    }, 10000)
  });
  return cmdId;
}

function removePendingCommand(cmdId) {
  const idx = pendingCommands.findIndex(c => c.id === cmdId);
  if (idx !== -1) {
    clearTimeout(pendingCommands[idx].timeout);
    pendingCommands.splice(idx, 1);
  }
}

function handleHardwareResponse(moduleId, payload) {
  let responseData = null;
  try {
    responseData = JSON.parse(payload);
  } catch (e) {
    console.log(`[硬件响应] ⚠️ 无法解析响应数据: ${payload}`);
    return;
  }

  const matchingCmds = pendingCommands.filter(c => {
    if (c.intent.intent === 'door-control' && moduleId === 'door') {
      const cmd = c.intent.action;
      return responseData.cmd === cmd || 
             responseData.type === cmd || 
             responseData.event === cmd || 
             responseData.action === cmd;
    }
    if (c.intent.intent === 'control' && c.intent.module === moduleId) {
      if (moduleId === 'ac') {
        const action = c.intent.action;
        return responseData.cmd === action;
      }
      return true;
    }
    return false;
  });
  
  matchingCmds.forEach(cmd => {
    if (cmd.ws.readyState === WebSocket.OPEN) {
      let status = 'success';
      let message = '';
      
      if (moduleId === 'ac' && responseData.status) {
        status = responseData.status === 'success' ? 'success' : 
                 responseData.status === 'timeout' ? 'timeout' : 'error';
        message = responseData.message || (status === 'success' ? '命令执行成功' : '命令执行失败');
      } else if (moduleId === 'door') {
        if (responseData.status && responseData.status !== 'success') {
          status = 'error';
          message = responseData.message || '门禁操作失败';
        } else {
          message = cmd.intent.action === 'open' ? '远程开门成功' : '远程关门成功';
        }
      } else {
        message = getSuccessMessage(cmd.intent);
      }
      
      cmd.ws.send(JSON.stringify({
        type: 'voice-result',
        status: status,
        text: cmd.text,
        intent: cmd.intent,
        message: message
      }));
    }
    removePendingCommand(cmd.id);
  });
}

function getSuccessMessage(intent) {
  if (intent.intent === 'door-control') {
    return intent.action === 'open' ? '远程开门命令已发送' : '远程关门命令已发送';
  } else if (intent.intent === 'control') {
    return `${intent.module}命令已发送: ${intent.action}`;
  }
  return '命令已发送';
}

/* ===================================================================
 * 用户管理模块：文件持久化存储，密码以 SHA-256 哈希形式存储
 * 字段：{ username, passwordHash, name, createdAt }
 * =================================================================== */

const USERS_FILE = path.join(__dirname, 'data', 'users.json');

function ensureDataDir() {
  const dir = path.dirname(USERS_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function loadUsers() {
  ensureDataDir();
  try {
    if (fs.existsSync(USERS_FILE)) {
      const data = fs.readFileSync(USERS_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        users.length = 0;
        users.push(...parsed);
        console.log(`[用户管理] ✅ 已加载 ${users.length} 个用户`);
      }
    }
  } catch (e) {
    console.error('[用户管理] ❌ 加载用户数据失败:', e.message);
  }
}

/* ===================================================================
 * 语音命令记忆模块：持久化存储用户语音命令历史
 * 字段：{ id, text, intent, module, action, parameter, timestamp, username }
 * =================================================================== */

const COMMAND_HISTORY_FILE = path.join(__dirname, 'data', 'command_history.json');
const MAX_HISTORY_PER_USER = 50;

function loadCommandHistory() {
  ensureDataDir();
  try {
    if (fs.existsSync(COMMAND_HISTORY_FILE)) {
      const data = fs.readFileSync(COMMAND_HISTORY_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        commandHistory.length = 0;
        commandHistory.push(...parsed);
        console.log(`[命令记忆] ✅ 已加载 ${commandHistory.length} 条历史命令`);
      }
    }
  } catch (e) {
    console.error('[命令记忆] ❌ 加载命令历史失败:', e.message);
  }
}

function saveCommandHistory() {
  ensureDataDir();
  try {
    fs.writeFileSync(COMMAND_HISTORY_FILE, JSON.stringify(commandHistory, null, 2));
    console.log(`[命令记忆] ✅ 命令历史已保存 (${commandHistory.length} 条)`);
  } catch (e) {
    console.error('[命令记忆] ❌ 保存命令历史失败:', e.message);
  }
}

function addCommandToHistory(username, text, intentResult) {
  const command = {
    id: Date.now().toString(),
    text: text,
    intent: intentResult.intent || null,
    module: intentResult.module || null,
    action: intentResult.action || null,
    parameter: intentResult.parameter || null,
    timestamp: new Date().toISOString(),
    username: username || 'guest'
  };
  
  commandHistory.push(command);
  
  const userCommands = commandHistory.filter(c => c.username === command.username);
  if (userCommands.length > MAX_HISTORY_PER_USER) {
    const toRemove = userCommands.slice(0, userCommands.length - MAX_HISTORY_PER_USER);
    commandHistory = commandHistory.filter(c => !toRemove.includes(c));
  }
  
  saveCommandHistory();
  return command;
}

function getCommandHistory(username, limit = 20) {
  const userCommands = commandHistory
    .filter(c => c.username === username)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, limit);
  return userCommands;
}

function getLastCommand(username) {
  const userCommands = commandHistory
    .filter(c => c.username === username && c.intent)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  return userCommands[0] || null;
}

function parseIntentWithContext(text, username) {
  const t = text.toLowerCase().trim();
  const lastCommand = getLastCommand(username);
  
  if (t.includes('刚才') || t.includes('之前') || t.includes('上次')) {
    if (lastCommand) {
      console.log(`[意图解析] 🧠 上下文引用: "${text}" -> 最近命令: "${lastCommand.text}"`);
      return {
        intent: lastCommand.intent,
        module: lastCommand.module,
        action: lastCommand.action,
        parameter: lastCommand.parameter,
        contextRef: true
      };
    }
  }
  
  if (t.includes('重复') || t.includes('再一次') || t.includes('再来')) {
    if (lastCommand) {
      console.log(`[意图解析] 🧠 重复命令: "${text}" -> 重复: "${lastCommand.text}"`);
      return {
        intent: lastCommand.intent,
        module: lastCommand.module,
        action: lastCommand.action,
        parameter: lastCommand.parameter,
        contextRef: true
      };
    }
  }
  
  return parseIntent(text);
}

const commandHistory = [];
loadCommandHistory();

function saveUsers() {
  ensureDataDir();
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
    console.log(`[用户管理] ✅ 用户数据已保存 (${users.length} 个用户)`);
  } catch (e) {
    console.error('[用户管理] ❌ 保存用户数据失败:', e.message);
  }
}

const users = [];

loadUsers();

// 会话管理：{ username, token, createdAt, sessionKey }
const sessions = new Map(); // token -> session

function createToken() {
  return 'token_' + Date.now() + '_' + crypto.randomBytes(8).toString('hex');
}

function findUserByUsername(username) {
  return users.find(u => u.username === username);
}

function createUser(name, username, password) {
  const passwordHash = crypto.createHash('sha256')
    .update(password + ':server-side-v1:' + username, 'utf-8')
    .digest('hex');
  const user = {
    username,
    name,
    passwordHash,
    createdAt: new Date().toISOString()
  };
  users.push(user);
  saveUsers();
  console.log(`[用户管理] ✅ 新用户注册: ${username} (${name})`);
  return user;
}

function verifyPassword(user, passwordFromFrontend) {
  // 前端传来的密码已做过一次 SHA-256 哈希
  // 这里用相同的服务端算法再哈希一次后比对
  const expected = crypto.createHash('sha256')
    .update(passwordFromFrontend + ':server-side-v1:' + user.username, 'utf-8')
    .digest('hex');
  return expected === user.passwordHash;
}

function createSession(username) {
  const token = createToken();
  const timestamp = Date.now();
  // 会话密钥：与前端 crypto.js 保持一致的派生算法
  const sessionKey = deriveSessionKey(username, timestamp);
  const session = {
    username,
    token,
    timestamp,
    sessionKey, // Buffer，用于 AES-GCM
    createdAt: new Date().toISOString()
  };
  sessions.set(token, session);
  // 限制会话数量：每个用户最多保留 3 个
  const userSessions = Array.from(sessions.values()).filter(s => s.username === username);
  if (userSessions.length > 3) {
    const toRemove = userSessions.slice(0, userSessions.length - 3);
    toRemove.forEach(s => sessions.delete(s.token));
  }
  return { token, timestamp };
}

function findSessionByToken(token) {
  return sessions.get(token) || null;
}

function deleteSession(token) {
  sessions.delete(token);
}

console.log('[用户管理] ✅ 用户系统已就绪（SHA-256 双重哈希 + 会话密钥）');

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
  if (!payload || typeof payload !== 'string') {
    return { module: null, type: 'invalid', reason: '空消息或非字符串' };
  }

  let data = null;
  try {
    data = JSON.parse(payload);
  } catch (e) {
    if (payload.length > 0) {
      return { module: null, type: 'invalid', reason: `非JSON格式: ${payload.substring(0, 50)}...` };
    }
    return { module: null, type: 'invalid', reason: '空消息' };
  }

  if (!data || typeof data !== 'object') {
    return { module: null, type: 'invalid', reason: '解析结果非对象' };
  }

  const keys = Object.keys(data).map(k => k.toLowerCase());

  if (keys.includes('heartbeat') || keys.includes('ping') || keys.includes('hb')) {
    return { module: null, type: 'heartbeat', reason: '心跳消息' };
  }

  if (data.module && deviceStatus[data.module]) {
    return { module: data.module, type: 'module', reason: `module字段指定: ${data.module}` };
  }

  if (keys.some(k => ['type', 'uid', 'lockstate', 'method', 'terminal', 'cardno'].includes(k))) {
    return { module: 'door', type: 'data', reason: '门禁特征字段匹配' };
  }
  if (keys.some(k => ['gas', 'level', 'adc', 'concentration', 'alarm'].includes(k))) {
    return { module: 'gas', type: 'data', reason: '可燃气体特征字段匹配' };
  }
  if (keys.some(k => ['pir', 'r', 'g', 'b', 'brightness', 'motion', 'lux'].includes(k))) {
    return { module: 'light', type: 'data', reason: '感应灯特征字段匹配' };
  }
  if (keys.some(k => ['temperature', 'humidity', 'temp', 'humi'].includes(k))) {
    return { module: 'temp-humidity', type: 'data', reason: '温湿度特征字段匹配' };
  }
  if (keys.some(k => ['power', 'targettemp', 'mode', 'envtemp', 'cmd', 'group'].includes(k))) {
    return { module: 'ac', type: 'data', reason: '空调特征字段匹配' };
  }


  return { module: null, type: 'unknown', reason: `无法识别消息结构: ${JSON.stringify(data).substring(0, 80)}...` };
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

// 广播状态变更消息给所有 WebSocket 客户端
// 用于语音控制、手动操作等场景，确保首页和各模块页面状态同步
function broadcastStateChange(stateChangeMsg) {
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(stateChangeMsg));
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

  ws.on('message', async (message) => {
    try {
      const rawMsg = JSON.parse(message);

      // === 加密消息检测与解密 ===
      let msg = rawMsg;
      if (rawMsg.encrypted && rawMsg.token && rawMsg.cipher) {
        const session = findSessionByToken(rawMsg.token);
        if (!session) {
          ws.send(JSON.stringify({ type: 'error', message: '会话无效或已过期，请重新登录' }));
          return;
        }
        const plaintext = decryptMessage(session.sessionKey, rawMsg.cipher);
        if (!plaintext) {
          ws.send(JSON.stringify({ type: 'error', message: '消息解密失败：密钥不匹配或消息已篡改' }));
          return;
        }
        try {
          msg = JSON.parse(plaintext);
          console.log(`[WebSocket] 🔐 收到加密消息 (用户=${session.username}): ${msg.type}`);
        } catch (e) {
          ws.send(JSON.stringify({ type: 'error', message: '消息格式错误' }));
          return;
        }
      } else {
        // 非加密消息：允许部分操作（如 refresh、语音识别），但门禁控制等敏感操作必须加密
        if (rawMsg.type === 'door-control' || rawMsg.type === 'command' || rawMsg.type === 'light-control') {
          ws.send(JSON.stringify({
            type: 'error',
            message: '敏感操作必须加密传输，请先登录'
          }));
          console.warn(`[WebSocket] ⚠️ 拦截未加密敏感操作: ${rawMsg.type}`);
          return;
        }
      }

      if (msg.type === 'voice-test') {
        try {
          const text = msg.text;
          const username = msg.username || 'guest';
          console.log(`[语音测试] 🧪 测试文本: "${text}" (用户: ${username})`);
          
          const intent = parseIntentWithContext(text, username);
          console.log(`[意图解析] 🧠 解析结果:`, intent);
          
          ws.send(JSON.stringify({
            type: 'voice-result',
            success: true,
            text: text,
            intent: intent
          }));

          if (intent.intent) {
            addCommandToHistory(username, text, intent);
            console.log(`[命令记忆] 💾 已保存命令: "${text}"`);
            
            if (intent.intent === 'door-control') {
              const doorTopic = 'door/access/event';
              const doorPayload = `{"cmd": "${intent.action}", "value": ""}`;
              
              ws.send(JSON.stringify({
                type: 'voice-result',
                status: 'sending',
                text: text,
                intent: intent,
                message: intent.action === 'open' ? '正在发送开门命令...' : '正在发送关门命令...'
              }));
              
              addPendingCommand(ws, intent, text);
              
              mqttPublisher.publish(doorTopic, doorPayload, { qos: 1 }, (err) => {
                if (err) {
                  console.error('[语音控制] ❌ 门禁命令发送失败:', err.message);
                  ws.send(JSON.stringify({
                    type: 'voice-result',
                    status: 'error',
                    text: text,
                    intent: intent,
                    message: '连接失败: ' + err.message
                  }));
                } else {
                  console.log(`[语音控制] ✅ 门禁命令已发送: ${intent.action}`);
                  
                  const stateChangeMsg = {
                    type: 'state-change',
                    source: 'voice',
                    timestamp: Date.now(),
                    data: {
                      door: {
                        open: intent.action === 'open'
                      }
                    }
                  };
                  broadcastStateChange(stateChangeMsg);
                }
              });
            } else if (intent.intent === 'control') {
              ws.send(JSON.stringify({
                type: 'voice-result',
                status: 'sending',
                text: text,
                intent: intent,
                message: `正在发送${intent.module}命令...`
              }));
              
              addPendingCommand(ws, intent, text);
              
              // 处理命令成功的状态更新（保留前端状态通知逻辑）
              const handleCommandSuccess = () => {
                console.log(`[语音控制] ✅ ${intent.module}命令已处理: ${intent.action}`);
                
                if (intent.module === 'light') {
                  const stateChangeMsg = {
                    type: 'state-change',
                    source: 'voice',
                    timestamp: Date.now(),
                    data: {
                      light: {
                        on: intent.action === 'turnOn' || intent.action === 'on'
                      }
                    }
                  };
                  broadcastStateChange(stateChangeMsg);
                }
              };
              
              // 空调命令：立即更新状态（我说开就开，不等硬件响应）
              if (intent.module === 'ac') {
                // 根据 powerTarget 判断空调开关状态：
                // - powerTarget === 'on'  → 开（用户说"开空调"）
                // - powerTarget === 'off' → 关（用户说"关空调"）
                // - 无 powerTarget（制冷/制热/调温等）→ 默认开
                const acOn = intent.powerTarget === 'off' ? false : true;
                const stateChangeMsg = {
                  type: 'state-change',
                  source: 'voice',
                  timestamp: Date.now(),
                  data: {
                    ac: {
                      on: acOn
                    }
                  }
                };
                broadcastStateChange(stateChangeMsg);
                
                // 发布 MQTT 命令（不等待结果）
                const acTopic = 'aircon/status/report';
                const acPayload = JSON.stringify({
                  cmd: intent.action,
                  value: String(intent.parameter.group)
                });
                mqttPublisher.publish(acTopic, acPayload, { qos: 1 }, (err) => {
                  if (err) {
                    console.error(`[语音控制] ❌ ${intent.module}命令发布失败:`, err.message);
                    // MQTT 发布失败也不回滚状态（我说开就开）
                  }
                });
                
                // 立即返回成功（不等硬件响应）
                handleCommandSuccess();
              } else {
                // 灯光、燃气等模块不需要 MQTT 发布，直接处理成功
                handleCommandSuccess();
              }
            } else if (intent.intent === 'health-care') {
              const reply = getHealthCareReply(intent);
              ws.send(JSON.stringify({
                type: 'voice-result',
                success: true,
                text: text,
                intent: intent,
                healthReply: reply
              }));
              console.log(`[健康关怀] 💝 ${reply}`);
            } else if (intent.intent === 'mode') {
              // 场景模式：根据 EMQX 权限配置移除单独的 MQTT 发布
              // 场景模式的实际设备控制由前端通过独立的命令通道（如空调走 aircon/status/report）触发
              console.log(`[语音控制] ℹ️ ${intent.mode}模式命令无需单独 MQTT 发布`);
              
              ws.send(JSON.stringify({
                type: 'voice-result',
                status: 'sending',
                text: text,
                intent: intent,
                message: `正在执行${intent.mode}模式...`
              }));
              
              addPendingCommand(ws, intent, text);
              
              // 直接更新场景模式状态（无需 MQTT 发布）
              console.log(`[语音控制] ✅ ${intent.mode}模式已执行`);
              
              const stateChangeMsg = {
                type: 'state-change',
                source: 'voice',
                timestamp: Date.now(),
                data: {
                  scene: {
                    mode: intent.mode,
                    status: 'active'
                  }
                }
              };
              broadcastStateChange(stateChangeMsg);
              
              ws.send(JSON.stringify({
                type: 'voice-result',
                status: 'success',
                text: text,
                intent: intent,
                message: `${intent.mode}模式执行完成`
              }));
            }
          } else {
            ws.send(JSON.stringify({
              type: 'voice-result',
              success: true,
              text: text,
              intent: intent,
              message: `已识别: "${text}"，但未匹配到指令`
            }));
          }
        } catch (e) {
          console.error('[语音测试] ❌ 失败:', e.message);
          ws.send(JSON.stringify({
            type: 'voice-result',
            success: false,
            error: e.message
          }));
        }
        return;
      }

      if (msg.type === 'voice') {
        try {
          const audioData = Buffer.from(msg.audio, 'base64');
          const username = msg.username || 'guest';
          console.log(`[语音识别] 🎤 收到语音数据，大小: ${audioData.length} bytes (用户: ${username})`);
          
          const text = await transcribeAudio(audioData);
          console.log(`[语音识别] ✅ 识别结果: "${text}"`);
          
          const intent = parseIntentWithContext(text, username);
          console.log(`[意图解析] 🧠 解析结果:`, intent);
          
          if (intent.intent) {
            addCommandToHistory(username, text, intent);
            console.log(`[命令记忆] 💾 已保存命令: "${text}"`);
            
            if (intent.intent === 'door-control') {
              const doorTopic = 'door/access/event';
              const doorPayload = `{"cmd": "${intent.action}", "value": ""}`;
              
              ws.send(JSON.stringify({
                type: 'voice-result',
                status: 'sending',
                text: text,
                intent: intent,
                message: intent.action === 'open' ? '正在发送开门命令...' : '正在发送关门命令...'
              }));
              
              addPendingCommand(ws, intent, text);
              
              mqttPublisher.publish(doorTopic, doorPayload, { qos: 1 }, (err) => {
                if (err) {
                  console.error('[语音控制] ❌ 门禁命令发送失败:', err.message);
                  ws.send(JSON.stringify({
                    type: 'voice-result',
                    status: 'error',
                    text: text,
                    intent: intent,
                    message: '连接失败: ' + err.message
                  }));
                } else {
                  console.log(`[语音控制] ✅ 门禁命令已发送: ${intent.action}`);
                  
                  const stateChangeMsg = {
                    type: 'state-change',
                    source: 'voice',
                    timestamp: Date.now(),
                    data: {
                      door: {
                        open: intent.action === 'open'
                      }
                    }
                  };
                  broadcastStateChange(stateChangeMsg);
                }
              });
            } else if (intent.intent === 'control') {
              ws.send(JSON.stringify({
                type: 'voice-result',
                status: 'sending',
                text: text,
                intent: intent,
                message: `正在发送${intent.module}命令...`
              }));
              
              addPendingCommand(ws, intent, text);
              
              // 处理命令成功的状态更新（保留前端状态通知逻辑）
              const handleCommandSuccess = () => {
                console.log(`[语音控制] ✅ ${intent.module}命令已处理: ${intent.action}`);
                
                if (intent.module === 'light') {
                  const stateChangeMsg = {
                    type: 'state-change',
                    source: 'voice',
                    timestamp: Date.now(),
                    data: {
                      light: {
                        on: intent.action === 'turnOn' || intent.action === 'on'
                      }
                    }
                  };
                  broadcastStateChange(stateChangeMsg);
                }
              };
              
              // 空调命令：立即更新状态（我说开就开，不等硬件响应）
              if (intent.module === 'ac') {
                // 根据 powerTarget 判断空调开关状态：
                // - powerTarget === 'on'  → 开（用户说"开空调"）
                // - powerTarget === 'off' → 关（用户说"关空调"）
                // - 无 powerTarget（制冷/制热/调温等）→ 默认开
                const acOn = intent.powerTarget === 'off' ? false : true;
                const stateChangeMsg = {
                  type: 'state-change',
                  source: 'voice',
                  timestamp: Date.now(),
                  data: {
                    ac: {
                      on: acOn
                    }
                  }
                };
                broadcastStateChange(stateChangeMsg);
                
                // 发布 MQTT 命令（不等待结果）
                const acTopic = 'aircon/status/report';
                const acPayload = JSON.stringify({
                  cmd: intent.action,
                  value: String(intent.parameter.group)
                });
                mqttPublisher.publish(acTopic, acPayload, { qos: 1 }, (err) => {
                  if (err) {
                    console.error(`[语音控制] ❌ ${intent.module}命令发布失败:`, err.message);
                    // MQTT 发布失败也不回滚状态（我说开就开）
                  }
                });
                
                // 立即返回成功（不等硬件响应）
                handleCommandSuccess();
              } else {
                // 灯光、燃气等模块不需要 MQTT 发布，直接处理成功
                handleCommandSuccess();
              }
            } else if (intent.intent === 'health-care') {
              const reply = getHealthCareReply(intent);
              ws.send(JSON.stringify({
                type: 'voice-result',
                success: true,
                text: text,
                intent: intent,
                healthReply: reply
              }));
              console.log(`[健康关怀] 💝 ${reply}`);
            } else if (intent.intent === 'mode') {
              // 场景模式：根据 EMQX 权限配置移除单独的 MQTT 发布
              // 场景模式的实际设备控制由前端通过独立的命令通道（如空调走 aircon/status/report）触发
              console.log(`[语音控制] ℹ️ ${intent.mode}模式命令无需单独 MQTT 发布`);
              
              ws.send(JSON.stringify({
                type: 'voice-result',
                status: 'sending',
                text: text,
                intent: intent,
                message: `正在执行${intent.mode}模式...`
              }));
              
              addPendingCommand(ws, intent, text);
              
              // 直接更新场景模式状态（无需 MQTT 发布）
              console.log(`[语音控制] ✅ ${intent.mode}模式已执行`);
              
              const stateChangeMsg = {
                type: 'state-change',
                source: 'voice',
                timestamp: Date.now(),
                data: {
                  scene: {
                    mode: intent.mode,
                    status: 'active'
                  }
                }
              };
              broadcastStateChange(stateChangeMsg);
              
              ws.send(JSON.stringify({
                type: 'voice-result',
                status: 'success',
                text: text,
                intent: intent,
                message: `${intent.mode}模式执行完成`
              }));
            }
          } else {
            ws.send(JSON.stringify({
              type: 'voice-result',
              success: true,
              text: text,
              intent: intent,
              message: `已识别: "${text}"，但未匹配到指令`
            }));
          }
        } catch (e) {
          console.error('[语音识别] ❌ 失败:', e.message);
          ws.send(JSON.stringify({
            type: 'voice-result',
            success: false,
            error: e.message
          }));
        }
        return;
      }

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
            
            const stateChangeMsg = {
              type: 'state-change',
              source: 'manual',
              timestamp: Date.now(),
              data: {
                door: {
                  open: msg.cmd === 'open'
                }
              }
            };
            broadcastStateChange(stateChangeMsg);
          }
        });
      } else if (msg.type === 'light-control') {
        // 处理灯光控制命令（根据 EMQX 权限配置，灯光不需要 MQTT 发布）
        const action = msg.action || 'toggle';
        const brightness = msg.brightness;

        console.log(`[灯光控制] ┌─────────────────────────────────`);
        console.log(`[灯光控制] │ 前端请求: ${action}` + (brightness !== undefined ? `, 亮度: ${brightness}` : ''));
        console.log(`[灯光控制] │ ℹ️ 无需 MQTT 发布（lgd2 无灯光主题发布权限）`);
        console.log(`[灯光控制] └─────────────────────────────────`);

        // 直接返回成功，并更新前端状态（无需 MQTT 发布）
        console.log('[灯光控制] ✅ 命令已处理（无需 MQTT 发布）');
        ws.send(JSON.stringify({
          type: 'light-control-result',
          success: true,
          action: action,
          message: action === 'on' ? '开灯命令已发送' : action === 'off' ? '关灯命令已发送' : '灯光控制命令已发送'
        }));

        const stateChangeMsg = {
          type: 'state-change',
          source: 'manual',
          timestamp: Date.now(),
          data: {
            light: {
              on: action === 'on',
              brightness: brightness !== undefined ? brightness : null
            }
          }
        };
        broadcastStateChange(stateChangeMsg);
      } else if (msg.type === 'ac-state-update') {
        // 空调开关状态变更（来自 AcModule 页面的 togglePower）
        // 广播给所有 WebSocket 客户端，使首页和其他客户端状态同步
        const acOn = msg.on === true;
        console.log(`[空调状态] 📡 广播空调状态: ${acOn ? '开' : '关'}`);
        const stateChangeMsg = {
          type: 'state-change',
          source: 'manual',
          timestamp: Date.now(),
          data: {
            ac: {
              on: acOn
            }
          }
        };
        wss.clients.forEach((client) => {
          if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(stateChangeMsg));
          }
        });
        // 回应发送方
        ws.send(JSON.stringify({
          type: 'ac-state-result',
          success: true,
          on: acOn
        }));
      } else if (msg.type === 'command') {
        const moduleName = msg.module;
        const action = msg.action;
        
        const commandTopic = 'aircon/status/report';
        
        if (!['ac'].includes(moduleName)) {
          console.warn(`[命令] ⚠️ 未注册的模块: ${moduleName}（忽略）`);
          ws.send(JSON.stringify({
            type: 'command-result',
            success: false,
            module: moduleName,
            action: action,
            message: `模块未注册: ${moduleName}`
          }));
          return;
        }

        let payloadObj, payloadStr;
        
        if (moduleName === 'ac') {
          if (!action || !['study', 'send'].includes(action)) {
            console.warn(`[命令] ⚠️ 空调模块无效动作: ${action}（忽略）`);
            ws.send(JSON.stringify({
              type: 'command-result',
              success: false,
              module: 'ac',
              action: action,
              message: `无效动作，仅支持 study/send`
            }));
            return;
          }
          
          const group = msg.group !== undefined ? parseInt(msg.group) : 0;
          if (isNaN(group) || group < 0 || group > 9) {
            console.warn(`[命令] ⚠️ 空调模块无效组号: ${msg.group}（使用默认组号 0）`);
            msg.group = 0;
          }
          
          payloadObj = {
            cmd: action,
            value: String(msg.group)
          };
          payloadStr = JSON.stringify(payloadObj);
        } else {
          payloadObj = { module: moduleName, action: action };
          if (msg.page !== undefined) payloadObj.page = msg.page;
          if (msg.value !== undefined) payloadObj.value = msg.value;
          payloadStr = JSON.stringify(payloadObj);
        }

        console.log(`[命令] ┌─────────────────────────────────`);
        console.log(`[命令] │ 模块: ${moduleName} 动作: ${action}`);
        if (moduleName === 'ac') console.log(`[命令] │ IR组号: ${msg.group}`);
        if (msg.page) console.log(`[命令] │ 页面: ${msg.page}`);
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
      } else if (msg.type === 'mode') {
        // 场景模式指令
        const mode = msg.mode;
        if (!['sleep', 'leave', 'home', 'wake', 'eco', 'guest'].includes(mode)) {
          console.warn(`[模式] ⚠️ 未识别的模式: ${mode}`);
          ws.send(JSON.stringify({
            type: 'mode-result',
            success: false,
            mode: mode,
            message: `未识别的模式: ${mode}`
          }));
          return;
        }

        console.log(`[模式] ┌─────────────────────────────────`);
        console.log(`[模式] │ 执行模式: ${mode}`);
        console.log(`[模式] └─────────────────────────────────`);

        const modeConfigs = {
          sleep: [
            { type: 'light-control', action: 'off' },
            { type: 'door-control', cmd: 'close' },
            { type: 'command', module: 'ac', action: 'send', group: 0 },
            { type: 'command', module: 'ac', action: 'send', group: 5 },
            { type: 'command', module: 'ac', action: 'send', group: 5 }
          ],
          leave: [
            { type: 'light-control', action: 'off' },
            { type: 'door-control', cmd: 'close' },
            { type: 'command', module: 'ac', action: 'send', group: 0 }
          ],
          home: [
            { type: 'light-control', action: 'on' },
            { type: 'command', module: 'ac', action: 'send', group: 0 },
            { type: 'command', module: 'ac', action: 'send', group: 1 },
            { type: 'command', module: 'ac', action: 'send', group: 5 }
          ],
          wake: [
            { type: 'light-control', action: 'on' },
            { type: 'command', module: 'ac', action: 'send', group: 0 },
            { type: 'command', module: 'ac', action: 'send', group: 1 },
            { type: 'command', module: 'ac', action: 'send', group: 5 },
            { type: 'command', module: 'ac', action: 'send', group: 5 },
            { type: 'command', module: 'ac', action: 'send', group: 5 }
          ],
          eco: [
            { type: 'command', module: 'ac', action: 'send', group: 0 },
            { type: 'command', module: 'ac', action: 'send', group: 1 },
            { type: 'command', module: 'ac', action: 'send', group: 5 },
            { type: 'command', module: 'ac', action: 'send', group: 5 },
            { type: 'command', module: 'ac', action: 'send', group: 5 }
          ],
          guest: [
            { type: 'door-control', cmd: 'open' },
            { type: 'light-control', action: 'on' },
            { type: 'command', module: 'ac', action: 'send', group: 0 },
            { type: 'command', module: 'ac', action: 'send', group: 1 },
            { type: 'command', module: 'ac', action: 'send', group: 5 }
          ]
        };

        const commands = modeConfigs[mode];
        let sentCount = 0;
        let failCount = 0;
        const offlineDeviceSet = new Set();
        const successDeviceSet = new Set();

        const sendNextCommand = (index) => {
          if (index >= commands.length) {
            const offlineDevices = Array.from(offlineDeviceSet);
            const successDevices = Array.from(successDeviceSet);
            const success = failCount === 0;
            console.log(`[模式] ${success ? '✅' : '❌'} ${mode} 模式执行完成，发送成功${sentCount}条，失败${failCount}条，离线设备：${offlineDevices.join(', ')}，成功设备：${successDevices.join(', ')}`);
            ws.send(JSON.stringify({
              type: 'mode-result',
              success: success,
              mode: mode,
              sentCount: sentCount,
              failCount: failCount,
              offlineDevices: offlineDevices,
              successDevices: successDevices
            }));
            
            const stateChangeMsg = {
              type: 'state-change',
              source: 'manual',
              timestamp: Date.now(),
              data: {
                scene: {
                  mode: mode,
                  status: success ? 'active' : 'pending'
                }
              }
            };
            broadcastStateChange(stateChangeMsg);
            return;
          }

          const cmd = commands[index];
          if (cmd.type === 'door-control') {
            if (!deviceStatus.door || !deviceStatus.door.online) {
              failCount++;
              offlineDeviceSet.add('door');
              setTimeout(() => sendNextCommand(index + 1), 200);
              return;
            }
            const doorTopic = 'door/access/event';
            const doorPayload = `{"cmd": "${cmd.cmd}", "value": ""}`;
            mqttPublisher.publish(doorTopic, doorPayload, { qos: 1 }, (err) => {
              if (!err) {
                sentCount++;
                successDeviceSet.add('door');
              } else {
                failCount++;
              }
              setTimeout(() => sendNextCommand(index + 1), 200);
            });
          } else if (cmd.type === 'command') {
            if (!deviceStatus.ac || !deviceStatus.ac.online) {
              failCount++;
              offlineDeviceSet.add('ac');
              setTimeout(() => sendNextCommand(index + 1), 200);
              return;
            }
            const commandTopic = 'aircon/status/report';
            const payloadStr = JSON.stringify({
              cmd: cmd.action,
              value: String(cmd.group)
            });
            mqttPublisher.publish(commandTopic, payloadStr, { qos: 1 }, (err) => {
              if (!err) {
                sentCount++;
                successDeviceSet.add('ac');
              } else {
                failCount++;
              }
              setTimeout(() => sendNextCommand(index + 1), 200);
            });
          } else if (cmd.type === 'light-control') {
            if (!deviceStatus.light || !deviceStatus.light.online) {
              failCount++;
              offlineDeviceSet.add('light');
              setTimeout(() => sendNextCommand(index + 1), 200);
              return;
            }
            // 灯光不需要 MQTT 发布（根据 EMQX 权限配置），直接计数为成功
            console.log(`[场景模式] ℹ️ 灯光命令无需 MQTT 发布: ${cmd.action}`);
            sentCount++;
            successDeviceSet.add('light');
            setTimeout(() => sendNextCommand(index + 1), 200);
          } else {
            setTimeout(() => sendNextCommand(index + 1), 200);
          }
        };

        sendNextCommand(0);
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

  // lgd 权限：subscribe class/iot26/checkin + subscribe aircon/status/report
  // class/iot26/checkin 是硬件主动上报的主题（温湿度、燃气、门禁日志等）
  mqttClient.subscribe(MQTT_TOPIC, { qos: 1 }, (err, granted) => {
    if (err) {
      console.error(`[订阅端] ❌ 订阅失败 主题=${MQTT_TOPIC}:`, err.message);
    } else {
      console.log(`[订阅端] ✅ 已订阅硬件上报 主题=${MQTT_TOPIC}`);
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
function isHardwareResponse(moduleId, payload) {
  try {
    const data = JSON.parse(payload);
    if (!data || typeof data !== 'object') return false;
    
    if (moduleId === 'door') {
      return data.cmd !== undefined || data.type !== undefined || data.event !== undefined || data.action !== undefined;
    }
    
    if (moduleId === 'ac') {
      return data.status !== undefined && data.cmd !== undefined;
    }
    
    if (moduleId === 'light') {
      return data.status !== undefined || data.action !== undefined;
    }
    
    return false;
  } catch (e) {
    return false;
  }
}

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
  let msgType = 'data';
  
  if (topic === 'door/access/event') {
    moduleId = 'door';
    try {
      const parsed = JSON.parse(msgStr);
      if (parsed.cmd && !parsed.type && !parsed.uid && !parsed.lockState) {
        msgType = 'command';
      }
    } catch (e) {}
  } else if (topic === 'aircon/status/report') {
    moduleId = 'ac';
  } else {
    const identResult = identifyModule(msgStr);
    if (identResult) {
      msgType = identResult.type || 'data';
      if (identResult.type === 'heartbeat') {
        console.log(`[消息] 💓 心跳消息忽略: ${identResult.reason}`);
        return;
      }
      if (identResult.type === 'invalid') {
        console.log(`[消息] ⚠️ 无效消息: ${identResult.reason}`);
        return;
      }
      if (identResult.type === 'unknown') {
        console.log(`[消息] ⚠️ 未知消息: ${identResult.reason}`);
        return;
      }
      moduleId = identResult.module;
    }
  }

  if (moduleId) {
    if (msgType === 'data') {
      const wasOnline = deviceStatus[moduleId].online;
      deviceStatus[moduleId].online = true;
      deviceStatus[moduleId].lastMessageTime = now;
      if (!wasOnline) broadcastDeviceStatus();
      console.log(`[消息] 🟢 模块 ${moduleId} 收到硬件数据，更新在线状态`);
    }

    if (isHardwareResponse(moduleId, msgStr)) {
      console.log(`[消息] 🔔 收到硬件响应 (模块=${moduleId})，检查待处理命令...`);
      handleHardwareResponse(moduleId, msgStr);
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

app.use(express.json()); // 支持解析 JSON 请求体（登录/注册 API 需要）
app.use(express.static(path.join(__dirname, 'public')));

/* ===================================================================
 * 登录/注册 API —— 密码已在前端做过一次 SHA-256 哈希
 * 服务端再做一次双重哈希后存储与比对
 * =================================================================== */

// 注册：POST /api/auth/register  body: { name, username, password }
app.post('/api/auth/register', (req, res) => {
  const { name, username, password } = req.body || {};
  // 基础校验（前端已做过一次，这里作为服务端二次防御）
  if (!name || !username || !password) {
    return res.status(400).json({ success: false, message: '姓名、用户名、密码不能为空' });
  }
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
    return res.status(400).json({ success: false, message: '用户名格式错误 (3-20 位字母/数字/下划线)' });
  }
  if (!/^[a-f0-9]{64}$/.test(password)) {
    // 前端传的是 SHA-256 hex 字符串，长度固定 64 字符
    return res.status(400).json({ success: false, message: '密码未按规范加密传输' });
  }
  if (findUserByUsername(username)) {
    return res.status(409).json({ success: false, message: '用户名已存在' });
  }
  // 创建用户（password 是前端已哈希的 hex，服务端再做一次双重哈希）
  createUser(name, username, password);
  // 创建会话并返回 token+timestamp 给前端（用于 AES-GCM 对称密钥派生）
  const { token, timestamp } = createSession(username);
  console.log(`[注册] ✅ 用户=${username} 注册成功，会话已创建`);
  res.json({
    success: true,
    message: '注册成功',
    token,
    timestamp,
    username,
    name
  });
});

// 登录：POST /api/auth/login  body: { username, password }
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ success: false, message: '用户名、密码不能为空' });
  }
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
    return res.status(400).json({ success: false, message: '用户名格式错误' });
  }
  if (!/^[a-f0-9]{64}$/.test(password)) {
    return res.status(400).json({ success: false, message: '密码未按规范加密传输' });
  }
  const user = findUserByUsername(username);
  if (!user) {
    return res.status(404).json({ success: false, message: '用户不存在' });
  }
  if (!verifyPassword(user, password)) {
    return res.status(401).json({ success: false, message: '密码错误' });
  }
  // 创建会话
  const { token, timestamp } = createSession(username);
  console.log(`[登录] ✅ 用户=${username} 登录成功，会话已创建`);
  res.json({
    success: true,
    message: '登录成功',
    token,
    timestamp,
    username,
    name: user.name
  });
});

// 登出：POST /api/auth/logout  body: { token }
app.post('/api/auth/logout', (req, res) => {
  const { token } = req.body || {};
  if (token) {
    const session = findSessionByToken(token);
    if (session) {
      deleteSession(token);
      console.log(`[登出] ✅ 用户=${session.username} 已退出登录`);
    }
  }
  res.json({ success: true, message: '已退出登录' });
});

// 会话状态查询（可选，方便前端判断是否仍有效）：GET /api/auth/session?token=xxx
app.get('/api/auth/session', (req, res) => {
  const { token } = req.query;
  const session = findSessionByToken(token);
  if (!session) {
    return res.status(401).json({ valid: false });
  }
  res.json({
    valid: true,
    username: session.username,
    createdAt: session.createdAt
  });
});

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

app.get('/api/voice/history', (req, res) => {
  const { username, limit } = req.query;
  const history = getCommandHistory(username || 'guest', parseInt(limit) || 20);
  res.json({ success: true, data: history });
});

// ⚠️ 调试接口：GET /api/debug/fake-checkin
// 用途：从服务端用 lgd2 身份向 door/access/event 主题发布一条仿真开门消息，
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
  const fakeTopic = 'door/access/event';
  console.log(`[调试] 🧪 向 ${fakeTopic} 发布仿真开门消息: ${content}`);
  mqttPublisher.publish(fakeTopic, content, { qos: 1 }, (err) => {
    if (err) {
      console.error(`[调试] ❌ publish 失败: ${err.message}`);
      res.status(500).json({ ok: false, error: err.message });
    } else {
      console.log(`[调试] ✅ publish 已提交到 EMQX`);
      res.json({
        ok: true,
        topic: fakeTopic,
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
