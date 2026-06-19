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

          <div class="control-section">
            <div class="control-title">远程控制</div>

            <!-- 开门控制卡片 -->
            <div class="control-card control-card-open">
              <div class="control-card-header">
                <div class="control-card-icon">🔓</div>
                <div class="control-card-title">远程开门</div>
              </div>
              <div class="control-card-body">
                <div class="control-format-label">发送到主题 door/access/event：</div>
                <pre class="control-format">{"cmd": "open", "value": ""}</pre>
                <button class="btn btn-success btn-lg" @click="remoteOpen" :disabled="isSendingControl">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 12h8M12 8v8"></path><rect x="6" y="10" width="12" height="4" rx="1" stroke="currentColor" stroke-width="2"></rect></svg>
                  发送开门命令
                </button>
              </div>
            </div>

            <!-- 关门控制卡片 -->
            <div class="control-card control-card-close">
              <div class="control-card-header">
                <div class="control-card-icon">🔒</div>
                <div class="control-card-title">远程关门</div>
              </div>
              <div class="control-card-body">
                <div class="control-format-label">发送到主题 door/access/event：</div>
                <pre class="control-format">{"cmd": "close", "value": ""}</pre>
                <button class="btn btn-primary btn-lg" @click="remoteLock" :disabled="isSendingControl">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="10" width="10" height="10" rx="1" stroke="currentColor" stroke-width="2"></rect><path d="M9 10V7a3 3 0 016 0v3"></path></svg>
                  发送关门命令
                </button>
              </div>
            </div>

            <!-- 操作反馈 -->
            <div v-if="controlMessage" :class="['control-feedback', controlSuccess ? 'success' : 'error']">
              <div class="feedback-icon">{{ controlSuccess ? '✅' : '❌' }}</div>
              <div class="feedback-content">
                <div class="feedback-title">{{ controlSuccess ? '发送成功' : '发送失败' }}</div>
                <div class="feedback-message">{{ controlMessage }}</div>
                <div v-if="lastSentPayload" class="feedback-payload">
                  <span class="feedback-payload-label">已发送数据:</span>
                  <pre class="feedback-payload-text">{{ lastSentPayload }}</pre>
                </div>
              </div>
            </div>

            <!-- MQTT 连接信息 -->
            <div class="mqtt-info">
              <div class="info-title">MQTT 连接参数</div>
              <div class="info-grid">
                <div class="info-item"><span class="info-key">Broker:</span><span class="info-value">10.42.76.240</span></div>
                <div class="info-item"><span class="info-key">Port:</span><span class="info-value">1883</span></div>
                <div class="info-item"><span class="info-key">主题:</span><span class="info-value">door/access/event</span></div>
                <div class="info-item"><span class="info-key">发送用户:</span><span class="info-value">lgd</span></div>
                <div class="info-item"><span class="info-key">订阅用户:</span><span class="info-value">lgd2</span></div>
              </div>
            </div>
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
          <div v-else class="message-timeline">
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

        <!-- 解析数据 -->
        <div v-if="activeTab === 'parsed'" class="module-content">
          <div v-if="displayMessages.length === 0" class="empty-state">
            <p>暂无数据</p>
            <p class="empty-hint">等待门禁解析数据推送...</p>
          </div>
          <table v-else class="data-table">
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
      let ws = null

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
              // 收到门禁设备响应消息时，也更新提示
              try {
                const parsed = JSON.parse(msg.data.payload);
                if (parsed.cmd === 'open') {
                  controlMessage.value = '✅ 门禁设备已响应，门已打开';
                  controlSuccess.value = true;
                } else if (parsed.cmd === 'close') {
                  controlMessage.value = '✅ 门禁设备已响应，门已锁定';
                  controlSuccess.value = true;
                } else if (parsed.type !== undefined) {
                  // 兼容其他格式的开门/关门事件
                  const eventDesc = parsed.type === 'open' ? '检测到开门事件' : parsed.type === 'close' ? '检测到关门事件' : '收到门禁消息';
                  controlMessage.value = `✅ ${eventDesc}`;
                  controlSuccess.value = true;
                }
                // 5秒后自动清除
                setTimeout(() => {
                  controlMessage.value = '';
                }, 5000);
              } catch (e) {}
            } else if (msg.type === 'status') {
              isConnected.value = msg.data[MODULE_ID] ? msg.data[MODULE_ID].online : false;
            } else if (msg.type === 'cleared') {
              messages.value = [];
            } else if (msg.type === 'door-control-result') {
              // 处理门禁控制命令的返回结果
              controlMessage.value = msg.message;
              controlSuccess.value = msg.success;
              if (msg.success) {
                lastSentPayload.value = `{"cmd": "${msg.cmd}", "value": ""}`;
              }
              console.log(`[${MODULE_ID}] 控制结果: ${msg.success ? '✅ 成功' : '❌ 失败'} - ${msg.message}`);
              console.log(`[${MODULE_ID}] 📦 已发送数据: ${lastSentPayload.value}`);
              // 3秒后自动清除提示（但如果收到设备响应会重新更新）
              setTimeout(() => {
                if (controlMessage.value === msg.message) {
                  controlMessage.value = '';
                }
              }, 5000);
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

      // 判断是否为纯控制命令（只有 cmd/value，没有实际设备信息）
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
          // 纯控制命令不视为设备状态
          if (isPureControlCommand(p)) return '等待设备上报...'
          // 优先 type 字段（设备状态上报）
          if (p.type !== undefined) return p.type === 'open' ? '已开锁' : p.type === 'close' ? '已锁定' : p.type
          // 其次 lockState/state
          return p.lockState || p.state || '--'
        } catch (e) { return '--' }
      })
      const latestMethod = Vue.computed(() => {
        if (messages.value.length === 0) return '--'
        try {
          const p = JSON.parse(messages.value[0].payload)
          // 纯控制命令不视为实际开门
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
            // 纯控制命令不显示为开门记录
            if (isPureControlCommand(p)) return null
            let lockState = '未知'
            let method = '未知'
            let user = '设备'

            // lockState 解析：优先 type（硬件主动上报：open/close）
            if (p.type !== undefined) {
              lockState = p.type === 'open' ? '已开锁' : p.type === 'close' ? '已锁定' : p.type
              if (p.terminal !== undefined) method = p.terminal
              else if (p.method !== undefined) method = p.method
            } else {
              lockState = p.lockState || p.state || '已锁定'
              if (p.terminal !== undefined) method = p.terminal
              else if (p.method !== undefined) method = p.method
            }

            // user 字段：uid -> user -> staffName -> 设备
            if (p.uid !== undefined) {
              const uidStr = String(p.uid)
              // 超过 16 位时首尾展示，避免表格过宽
              if (uidStr.length > 16) {
                user = uidStr.substring(0, 10) + '…' + uidStr.substring(uidStr.length - 4)
              } else {
                user = uidStr
              }
            } else if (p.user !== undefined) user = p.user
            else if (p.staffName !== undefined) user = p.staffName

            return { lockState: lockState, method: method, user: user, time: p.time || msg.timestamp, _key: msg.id }
          } catch (e) { return null }
        }).filter(Boolean) // 过滤掉 null（纯控制命令）
      })

      function sendDoorCommand(cmd) {
        if (isSendingControl.value) return
        if (!ws || ws.readyState !== WebSocket.OPEN) {
          controlMessage.value = 'WebSocket 未连接，请稍后重试'
          controlSuccess.value = false
          setTimeout(() => { controlMessage.value = '' }, 3000)
          return
        }

        isSendingControl.value = true
        const payload = `{"cmd": "${cmd}", "value": ""}`
        controlMessage.value = `正在发送${cmd === 'open' ? '开门' : '关门'}命令...`
        controlSuccess.value = true

        // 打印发送数据格式到控制台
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
          setTimeout(() => { controlMessage.value = '' }, 3000)
        }

        // 发送后重置状态
        setTimeout(() => {
          isSendingControl.value = false
        }, 500)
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

      return { messages, isConnected, activeTab, tabs, openCount, latestLockState, latestMethod, latestTime, displayMessages, remoteOpen, remoteLock, refreshData, clearMessages, controlMessage, controlSuccess, isSendingControl, lastSentPayload }
    }
  }
  window.DoorModule = DoorModule
})()
