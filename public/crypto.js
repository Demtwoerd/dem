/* ===================================================================
 * 前端加密工具模块 (crypto.js)
 * 用途：
 *   1. 密码本地哈希（SHA-256 + salt，用于登录/注册时加密传输密码）
 *   2. WebSocket 消息 AES-GCM 加密（敏感操作：门禁控制、设备命令等）
 *   3. HTTP 请求体 AES-GCM 加密
 * 
 * 依赖：浏览器 Web Crypto API (window.crypto.subtle)，无需额外安装
 * 注意：
 *   - 生产环境建议使用 HTTPS + WSS (WebSocket over TLS)
 *   - 此处实现的是应用层加密（在 TLS 之上再加一层）
 *   - 对称密钥通过前端登录/注册时与后端协商生成
 * =================================================================== */

(function () {
  'use strict';

  // 固定 salt（用于密码哈希，前后端一致）
  const PASSWORD_SALT = 'smarthome-openharmony-v1-salt';

  // 将字符串转换为 ArrayBuffer (UTF-8)
  function strToBuffer(str) {
    return new TextEncoder().encode(str);
  }

  // 将 ArrayBuffer 转换为字符串
  function bufferToStr(buf) {
    return new TextDecoder().decode(buf);
  }

  // 将 ArrayBuffer 转换为 Base64 字符串
  function bufferToBase64(buf) {
    const bytes = new Uint8Array(buf);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  // 将 Base64 字符串转换为 ArrayBuffer
  function base64ToBuffer(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  // 生成随机 12 字节 IV (AES-GCM 推荐)
  function generateIV() {
    return window.crypto.getRandomValues(new Uint8Array(12));
  }

  // 从用户名 + 会话 token 派生 AES 对称密钥
  // 注意：实际生产环境应该使用 TLS 握手 + Diffie-Hellman 密钥协商
  // 此处为简化方案：从服务器获取共享密钥派生材料
  async function deriveSessionKey(username, timestamp) {
    const material = `${username}:${timestamp}:smarthome-shared-secret-v1`;
    const keyMaterial = await window.crypto.subtle.digest(
      { name: 'SHA-256' },
      strToBuffer(material)
    );
    return window.crypto.subtle.importKey(
      'raw',
      keyMaterial,
      { name: 'AES-GCM' },
      false,
      ['encrypt', 'decrypt']
    );
  }

  // 使用 AES-GCM 加密数据 (返回 JSON 字符串 { iv, data, t })
  async function encryptMessage(key, plaintext) {
    const iv = generateIV();
    const encoded = strToBuffer(typeof plaintext === 'string' ? plaintext : JSON.stringify(plaintext));
    const encrypted = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      encoded
    );
    return {
      iv: bufferToBase64(iv),
      data: bufferToBase64(encrypted),
      t: Date.now()
    };
  }

  // 使用 AES-GCM 解密数据
  async function decryptMessage(key, cipherObj) {
    const iv = base64ToBuffer(cipherObj.iv);
    const data = base64ToBuffer(cipherObj.data);
    const decrypted = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      data
    );
    return bufferToStr(decrypted);
  }

  // 密码哈希 (SHA-256)：先哈希密码 + salt，再转换为 hex 字符串
  async function hashPassword(username, password) {
    const combined = `${username}:${PASSWORD_SALT}:${password}`;
    const hashBuffer = await window.crypto.subtle.digest(
      { name: 'SHA-256' },
      strToBuffer(combined)
    );
    const hashArray = new Uint8Array(hashBuffer);
    let hex = '';
    for (let i = 0; i < hashArray.byteLength; i++) {
      hex += hashArray[i].toString(16).padStart(2, '0');
    }
    return hex;
  }

  // 暴露到 window 全局，供 auth.html 及组件文件调用
  window.SmartHomeCrypto = {
    hashPassword,
    deriveSessionKey,
    encryptMessage,
    decryptMessage,
    // 工具方法也暴露，方便调试
    _util: { strToBuffer, bufferToStr, bufferToBase64, base64ToBuffer, generateIV }
  };
})();
