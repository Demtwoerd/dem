(function() {
  const DoorModule = {
    template: `
      <div class="module-page">
        <div class="breadcrumb">
          <a @click="$router.push('/')">首页</a>
          <span class="sep">/</span>
          <a @click="$router.push('/device')">设备控制</a>
          <span class="sep">/</span>
          <span class="current">门禁控制</span>
        </div>

        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>门禁控制</h2>
              <p>智能门锁状态监测，记录开门历史，支持远程控制</p>
            </div>
            <div class="header-actions">
              <button @click="refreshData" class="btn btn-primary">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 3"></path></svg>
                刷新数据
              </button>
              <button @click="clearMessages" class="btn btn-warning">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"></circle><path d="M8 12h8"></path></svg>
                清除历史数据
              </button>
            </div>
          </div>
        </div>

        <div class="status-card">
          <div class="status-row">
            <span :class="['status-tag', isConnected ? 'connected' : 'disconnected']">
              {{ isConnected ? '已连接' : '未连接' }}
            </span>
            <span class="status-text">共 {{ messages.length }} 条开门记录</span>
          </div>
        </div>

        <div class="tab-switcher">
          <button v-for="tab in tabs" :key="tab.id" :class="['tab-btn', { active: activeTab === tab.id }]" @click="activeTab = tab.id">{{ tab.label }}</button>
        </div>

        <!-- 模块主页 -->
        <div v-if="activeTab === 'home'" class="module-content">
          <div class="data-cards">
            <div class="data-card">
              <div class="data-label">门锁状态</div>
              <div class="data-value">{{ latestLockState }}</div>
              <div class="data-status">
                <span :class="['status-tag', latestLockState === '已锁定' ? 'connected' : 'disconnected']">{{ latestLockState }}</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">今日开门次数</div>
              <div class="data-value">{{ openCount }} <span class="unit">次</span></div>
              <div class="data-status">
                <span class="status-tag connected">今日统计</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">最近开门方式</div>
              <div class="data-value">{{ latestMethod }}</div>
              <div class="data-status">
                <span class="status-tag connected">{{ latestTime }}</span>
              </div>
            </div>
          </div>

          <div class="door-control-master">
            <div class="door-control-header">
              <div class="door-control-title">
                <svg class="door-control-title-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 21V5l9-2 9 2v16"/><path d="M3 21h18"/><path d="M12 5v16"/><circle cx="17" cy="13" r="1"/></svg>
                <span>远程控制</span>
              </div>
              <p class="door-control-subtitle">为家人开启一扇温暖的门，或锁定一份安心的守护</p>
            </div>

            <div class="door-control-panels">
              <div class="door-panel door-panel-open">
                <div class="door-panel-glow"></div>
                <div class="door-panel-visual">
                  <svg class="door-visual-svg" viewBox="0 0 120 140">
                    <defs>
                      <linearGradient id="warmGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#FFF5E6"/>
                        <stop offset="100%" stop-color="#FFE4C4"/>
                      </linearGradient>
                      <radialGradient id="sunGrad">
                        <stop offset="0%" stop-color="#FFD89B" stop-opacity="0.9"/>
                        <stop offset="100%" stop-color="#FFD89B" stop-opacity="0"/>
                      </radialGradient>
                    </defs>
                    <rect x="8" y="8" width="104" height="124" rx="6" fill="none" stroke="currentColor" stroke-width="2" opacity="0.4"/>
                    <g transform="skewY(-8)" opacity="0.9">
                      <rect x="18" y="18" width="46" height="104" rx="3" fill="url(#warmGrad)" stroke="currentColor" stroke-width="1.5"/>
                      <line x1="30" y1="40" x2="30" y2="110" stroke="currentColor" stroke-width="1" opacity="0.5"/>
                      <line x1="48" y1="40" x2="48" y2="110" stroke="currentColor" stroke-width="1" opacity="0.5"/>
                      <circle cx="56" cy="70" r="2.5" fill="currentColor" opacity="0.7"/>
                    </g>
                    <circle cx="90" cy="60" r="30" fill="url(#sunGrad)"/>
                    <circle cx="90" cy="60" r="8" fill="#FFD89B"/>
                  </svg>
                </div>
                <div class="door-panel-content">
                  <div class="door-panel-label">远程开门</div>
                  <div class="door-panel-desc">一键为家人打开大门，阳光与温暖即刻涌入</div>
                  <button class="door-action-btn door-action-btn-open" @click="remoteOpen" :disabled="isSendingControl">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
                    <span>立即开门</span>
                  </button>
                </div>
                <div class="door-panel-meta">
                  <span class="meta-dot meta-dot-open"></span>
                  <span>MQTT: door/access/event</span>
                  <span class="meta-code">{"cmd": "open", "value": ""}</span>
                </div>
              </div>

              <div class="door-panel door-panel-close">
                <div class="door-panel-glow"></div>
                <div class="door-panel-visual">
                  <svg class="door-visual-svg" viewBox="0 0 120 140">
                    <defs>
                      <linearGradient id="coolGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#E8E4F0"/>
                        <stop offset="100%" stop-color="#C8C3E0"/>
                      </linearGradient>
                      <radialGradient id="shieldGrad">
                        <stop offset="0%" stop-color="#9BB5FF" stop-opacity="0.4"/>
                        <stop offset="100%" stop-color="#9BB5FF" stop-opacity="0"/>
                      </radialGradient>
                    </defs>
                    <rect x="8" y="8" width="104" height="124" rx="6" fill="none" stroke="currentColor" stroke-width="2" opacity="0.4"/>
                    <rect x="18" y="18" width="84" height="104" rx="3" fill="url(#coolGrad)" stroke="currentColor" stroke-width="1.5"/>
                    <line x1="40" y1="30" x2="40" y2="110" stroke="currentColor" stroke-width="1" opacity="0.4"/>
                    <line x1="60" y1="30" x2="60" y2="110" stroke="currentColor" stroke-width="1" opacity="0.4"/>
                    <line x1="80" y1="30" x2="80" y2="110" stroke="currentColor" stroke-width="1" opacity="0.4"/>
                    <circle cx="72" cy="70" r="2.5" fill="currentColor" opacity="0.7"/>
                    <circle cx="90" cy="55" r="18" fill="url(#shieldGrad)"/>
                    <path d="M90 42l8 3v7c0 7-4 13-8 16-4-3-8-9-8-16v-7l8-3z" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.7"/>
                    <circle cx="90" cy="52" r="2" fill="currentColor" opacity="0.6"/>
                    <rect x="88" y="52" width="4" height="8" rx="1" fill="currentColor" opacity="0.6"/>
                  </svg>
                </div>
                <div class="door-panel-content">
                  <div class="door-panel-label">远程锁定</div>
                  <div class="door-panel-desc">一键锁定家中大门，为每一位家人筑起安全的屏障</div>
                  <button class="door-action-btn door-action-btn-close" @click="remoteLock" :disabled="isSendingControl">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="11" width="10" height="9" rx="1"/><path d="M9 11V7a3 3 0 016 0v4"/></svg>
                    <span>立即锁定</span>
                  </button>
                </div>
                <div class="door-panel-meta">
                  <span class="meta-dot meta-dot-close"></span>
                  <span>MQTT: door/access/event</span>
                  <span class="meta-code">{"cmd": "close", "value": ""}</span>
                </div>
              </div>
            </div>
          </div>

          <div v-if="controlMessage" :class="['door-feedback', pendingCmd ? 'pending' : (controlSuccess ? 'success' : 'error')]">
            <svg class="feedback-icon-svg feedback-spin" v-if="pendingCmd" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9" stroke-dasharray="4 4"/><path d="M12 3v5l3 2"/></svg>
            <svg class="feedback-icon-svg" v-else-if="controlSuccess" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>
            <svg class="feedback-icon-svg" v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/></svg>
            <div class="door-feedback-content">
              <div class="door-feedback-title">{{ pendingCmd ? '处理中' : (controlSuccess ? '发送成功' : '发送失败') }}</div>
              <div class="door-feedback-message">{{ controlMessage }}</div>
              <div v-if="lastSentPayload && !pendingCmd" class="door-feedback-payload">
                <span>已发送：</span><code>{{ lastSentPayload }}</code>
              </div>
            </div>
          </div>

          <div class="door-status-info">
            <svg class="door-status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>
            <div class="door-status-text">
              <div class="door-status-title">门禁控制服务已就绪</div>
              <div class="door-status-desc">系统已连接，可随时远程开关门</div>
            </div>
            <span :class="['door-status-badge', isConnected ? 'online' : 'offline']">
              {{ isConnected ? '在线' : '离线' }}
            </span>
          </div>

          <div v-if="messages.length === 0" class="empty-state">
            <p>暂无记录</p>
            <p class="empty-hint">等待门禁事件推送...</p>
          </div>
        </div>

        <!-- 原始消息 -->
        <div v-if="activeTab === 'raw'" class="module-content">
          <div v-if="messages.length === 0" class="empty-state">
            <p>暂无消息</p>
            <p class="empty-hint">等待门禁设备原始消息推送...</p>
          </div>
          <div v-else class="message-list-scroll">
            <div class="message-timeline">
              <div v-for="(msg, index) in messages.slice(0, 50)" :key="msg.id" class="timeline-item">
                <div class="timeline-dot"></div>
                <div class="timeline-content">
                  <div class="timeline-time">{{ msg.timestamp }}</div>
                  <div class="message-card">
                    <div class="message-meta"><span class="meta-item">序号: {{ index + 1 }}</span><span class="meta-item">模块: 门禁</span></div>
                    <pre class="message-body">{{ msg.payload }}</pre>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 解析数据 -->
        <div v-if="activeTab === 'parsed'" class="module-content">
          <div v-if="displayMessages.length === 0" class="empty-state">
            <p>暂无数据</p>
            <p class="empty-hint">等待门禁解析数据推送...</p>
          </div>
          <div v-else class="message-list-scroll">
            <table class="data-table">
              <thead><tr><th>门锁状态</th><th>开门方式</th><th>开门用户</th><th>时间</th></tr></thead>
              <tbody>
                <tr v-for="item in displayMessages" :key="item._key">
                  <td><span :class="['status-tag', item.lockState === '已锁定' ? 'connected' : 'disconnected']">{{ item.lockState }}</span></td>
                  <td>{{ item.method }}</td>
                  <td>{{ item.user }}</td>
                  <td>{{ item.time }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `,
    setup() {
      const MODULE_ID = 'door'
      const messages = Vue.ref([])
      const isConnected = Vue.ref(false)
      const activeTab = Vue.ref('home')
      const controlMessage = Vue.ref('')
      const controlSuccess = Vue.ref(true)
      const isSendingControl = Vue.ref(false)
      const lastSentPayload = Vue.ref('')
      const pendingCmd = Vue.ref(null)
      let ws = null
      let responseTimer = null

      function connectWebSocket() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        ws = new WebSocket(`${protocol}//${window.location.host}`);
        ws.onopen = () => { console.log(`[${MODULE_ID}] WebSocket 已连接`); };
        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === 'history') {
              messages.value = msg.data.filter(m => m.module === MODULE_ID);
            } else if (msg.type === 'new' && msg.data.module === MODULE_ID) {
              messages.value.unshift(msg.data);
              if (messages.value.length > 50) messages.value.pop();
              try {
                const parsed = JSON.parse(msg.data.payload);
                // 如果当前有等待响应的命令，检查这条消息是否是对应的设备响应
                if (pendingCmd.value) {
                  const cmd = pendingCmd.value;
                  const isDeviceResponse =
                    (parsed.cmd === cmd) ||
                    (parsed.type === cmd) ||
                    (parsed.event === cmd) ||
                    (parsed.action === cmd);
                  if (isDeviceResponse) {
                    controlMessage.value = cmd === 'open' ? '✅ 门禁设备已响应，门已打开' : '✅ 门禁设备已响应，门已锁定';
                    controlSuccess.value = true;
                    pendingCmd.value = null;
                    isSendingControl.value = false;
                    if (responseTimer) { clearTimeout(responseTimer); responseTimer = null; }
                    setTimeout(() => { controlMessage.value = ''; }, 5000);
                    console.log(`[${MODULE_ID}] ✅ 收到设备响应消息 (cmd=${cmd})`);
                  }
                } else {
                  // 没有等待中的命令，只是更新一下消息列表，不影响控制提示
                  if (parsed.cmd === 'open' || parsed.cmd === 'close' || parsed.type !== undefined) {
                    const eventDesc =
                      parsed.cmd === 'open' ? '检测到开门事件' :
                      parsed.cmd === 'close' ? '检测到关门事件' :
                      parsed.type === 'open' ? '检测到开门事件' :
                      parsed.type === 'close' ? '检测到关门事件' : '收到门禁消息';
                    // 没有等待中的命令时不覆盖用户控制提示
                  }
                }
              } catch (e) {}
            } else if (msg.type === 'status') {
              isConnected.value = msg.data[MODULE_ID] ? msg.data[MODULE_ID].online : false;
            } else if (msg.type === 'cleared') {
              messages.value = [];
            } else if (msg.type === 'door-control-result') {
              console.log(`[${MODULE_ID}] 控制结果 (MQTT): ${msg.success ? '✅ 成功' : '❌ 失败'} - ${msg.message}`);
              if (!msg.success) {
                // MQTT 发布失败：直接结束
                controlMessage.value = '❌ 发送失败：' + msg.message;
                controlSuccess.value = false;
                pendingCmd.value = null;
                isSendingControl.value = false;
                if (responseTimer) { clearTimeout(responseTimer); responseTimer = null; }
              } else {
                // MQTT 发布成功：显示中间状态，继续等待设备响应
                controlMessage.value = `📤 命令已发送到 MQTT (${msg.cmd === 'open' ? '开门' : '关门'})，等待设备响应...`;
                controlSuccess.value = true;
                lastSentPayload.value = `{"cmd": "${msg.cmd}", "value": ""}`;
              }
            }
          } catch (e) { console.error(`[${MODULE_ID}] 消息解析失败:`, e); }
        };
        ws.onclose = () => {
          console.log(`[${MODULE_ID}] WebSocket 已断开，3秒后重连...`);
          isConnected.value = false;
          setTimeout(connectWebSocket, 3000);
        };
        ws.onerror = (err) => { console.error(`[${MODULE_ID}] WebSocket 错误:`, err); };
      }

      Vue.onMounted(() => { connectWebSocket(); });
      Vue.onBeforeUnmount(() => { if (ws) { ws.close(); ws = null; } });

      const tabs = [
        { id: 'home', label: '模块主页' },
        { id: 'raw', label: '原始消息' },
        { id: 'parsed', label: '解析数据' }
      ]

      function isPureControlCommand(p) {
        if (p.cmd === undefined) return false
        const keys = Object.keys(p)
        return !keys.some(k =>
          ['terminal', 'uid', 'user', 'staffName', 'method', 'lockMethod',
           'lockState', 'state', 'type', 'lock_id', 'cardNo', 'timestamp'].includes(k)
        )
      }

      const openCount = Vue.computed(() => messages.value.length)
      const latestLockState = Vue.computed(() => {
        if (messages.value.length === 0) return '--'
        try {
          const p = JSON.parse(messages.value[0].payload)
          if (isPureControlCommand(p)) return '等待设备上报...'
          if (p.type !== undefined) return p.type === 'open' ? '已开锁' : p.type === 'close' ? '已锁定' : p.type
          return p.lockState || p.state || '--'
        } catch (e) { return '--' }
      })
      const latestMethod = Vue.computed(() => {
        if (messages.value.length === 0) return '--'
        try {
          const p = JSON.parse(messages.value[0].payload)
          if (isPureControlCommand(p)) return '--'
          if (p.terminal !== undefined) return p.terminal
          return p.method || '无记录'
        } catch (e) { return '--' }
      })
      const latestTime = Vue.computed(() => {
        if (messages.value.length === 0) return '无记录'
        try { const p = JSON.parse(messages.value[0].payload); return p.time || messages.value[0].timestamp }
        catch (e) { return messages.value[0].timestamp }
      })

      const displayMessages = Vue.computed(function() {
        return messages.value.slice(0, 50).map(function(msg) {
          try {
            const p = JSON.parse(msg.payload)
            if (isPureControlCommand(p)) return null
            let lockState = '未知'
            let method = '未知'
            let user = '设备'

            if (p.type !== undefined) {
              lockState = p.type === 'open' ? '已开锁' : p.type === 'close' ? '已锁定' : p.type
              if (p.terminal !== undefined) method = p.terminal
              else if (p.method !== undefined) method = p.method
            } else {
              lockState = p.lockState || p.state || '已锁定'
              if (p.terminal !== undefined) method = p.terminal
              else if (p.method !== undefined) method = p.method
            }

            if (p.uid !== undefined) {
              const uidStr = String(p.uid)
              if (uidStr.length > 16) {
                user = uidStr.substring(0, 10) + '…' + uidStr.substring(uidStr.length - 4)
              } else {
                user = uidStr
              }
            } else if (p.user !== undefined) user = p.user
            else if (p.staffName !== undefined) user = p.staffName

            return { lockState: lockState, method: method, user: user, time: p.time || msg.timestamp, _key: msg.id }
          } catch (e) { return null }
        }).filter(Boolean)
      })

      function sendDoorCommand(cmd) {
        if (isSendingControl.value) return
        if (!ws || ws.readyState !== WebSocket.OPEN) {
          controlMessage.value = 'WebSocket 未连接，请稍后重试'
          controlSuccess.value = false
          setTimeout(() => { controlMessage.value = '' }, 3000)
          return
        }

        // 设置状态：记录当前等待响应的命令
        isSendingControl.value = true
        pendingCmd.value = cmd
        const payload = `{"cmd": "${cmd}", "value": ""}`
        lastSentPayload.value = payload
        controlMessage.value = `正在发送${cmd === 'open' ? '开门' : '关门'}命令...`
        controlSuccess.value = true

        console.log(`[${MODULE_ID}] ========================================`)
        console.log(`[${MODULE_ID}] 📤 发送门禁控制命令`)
        console.log(`[${MODULE_ID}] 主题: door/access/event`)
        console.log(`[${MODULE_ID}] 数据: ${payload}`)
        console.log(`[${MODULE_ID}] 操作: ${cmd === 'open' ? '🔓 开门' : '🔒 关门'}`)
        console.log(`[${MODULE_ID}] ========================================`)

        try {
          ws.send(JSON.stringify({ type: 'door-control', cmd: cmd }))
        } catch (e) {
          console.error(`[${MODULE_ID}] 发送命令失败:`, e)
          controlMessage.value = '发送失败: ' + e.message
          controlSuccess.value = false
          pendingCmd.value = null
          isSendingControl.value = false
          setTimeout(() => { controlMessage.value = '' }, 3000)
          return
        }

        // 10 秒超时：如果未收到设备响应则提示
        if (responseTimer) clearTimeout(responseTimer)
        responseTimer = setTimeout(() => {
          if (pendingCmd.value === cmd) {
            console.log(`[${MODULE_ID}] ⏱ 超时：10秒内未收到设备响应`)
            controlMessage.value = `⚠️ 命令已发送到 MQTT，但 10 秒内未收到设备响应，请检查设备是否在线`
            controlSuccess.value = false
            pendingCmd.value = null
            isSendingControl.value = false
          }
        }, 10000)
      }

      function remoteOpen() {
        console.log('Remote: open door via MQTT')
        sendDoorCommand('open')
      }

      function remoteLock() {
        console.log('Remote: lock door via MQTT')
        sendDoorCommand('close')
      }

      function refreshData() { console.log('Refresh door data') }
      function clearMessages() { messages.value = [] }

      return { messages, isConnected, activeTab, tabs, openCount, latestLockState, latestMethod, latestTime, displayMessages, remoteOpen, remoteLock, refreshData, clearMessages, controlMessage, controlSuccess, isSendingControl, lastSentPayload, pendingCmd }
    }
  }
  window.DoorModule = DoorModule
})()
