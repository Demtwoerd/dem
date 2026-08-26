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

  // 纯 JS SHA-256（当 Web Crypto API 不可用时使用，如非 HTTPS 环境）
  // 输出 64 字符小写 hex 字符串，与 window.crypto.subtle.digest('SHA-256', ...) 完全一致
  function pureJsSha256Hex(text) {
    function rotr(n, x) { return (x >>> n) | (x << (32 - n)); }
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const bytes = Array.from(new TextEncoder().encode(text));
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    bytes.push(0, 0, 0, 0);
    bytes.push((bitLen >>> 24) & 0xff, (bitLen >>> 16) & 0xff, (bitLen >>> 8) & 0xff, bitLen & 0xff);
    for (let i = 0; i < bytes.length; i += 64) {
      const W = new Array(64);
      for (let t = 0; t < 16; t++) {
        W[t] = ((bytes[i + t*4] << 24) | (bytes[i + t*4 + 1] << 16) | (bytes[i + t*4 + 2] << 8) | bytes[i + t*4 + 3]) | 0;
      }
      for (let t = 16; t < 64; t++) {
        const s0 = rotr(7, W[t-15]) ^ rotr(18, W[t-15]) ^ (W[t-15] >>> 3);
        const s1 = rotr(17, W[t-2]) ^ rotr(19, W[t-2]) ^ (W[t-2] >>> 10);
        W[t] = (W[t-16] + s0 + W[t-7] + s1) | 0;
      }
      let [a,b,c,d,e,f,g,h] = H;
      for (let t = 0; t < 64; t++) {
        const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
        const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
        const mj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + mj) | 0;
        h = g; g = f; f = e;
        e = (d + temp1) | 0;
        d = c; c = b; b = a;
        a = (temp1 + temp2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    let hex = '';
    for (let i = 0; i < 8; i++) hex += (H[i] >>> 0).toString(16).padStart(8, '0');
    return hex;
  }

  // 密码哈希 (SHA-256)：先哈希密码 + salt，再转换为 hex 字符串
  // 当 window.crypto.subtle 不可用时（如非安全上下文 HTTP 环境），
  // 自动 fallback 到纯 JS 实现，保证登录/注册功能正常。
  async function hashPassword(username, password) {
    const combined = `${username}:${PASSWORD_SALT}:${password}`;
    if (window.crypto && window.crypto.subtle && typeof window.crypto.subtle.digest === 'function') {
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
    // Fallback: 纯 JS SHA-256（用于 HTTP 等非安全上下文）
    return pureJsSha256Hex(combined);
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
