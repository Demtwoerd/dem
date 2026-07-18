(function() {
  const DoorModule = {
    template: `
      <div class="module-page">
        <div class="breadcrumb">
          <a @click="$router.push('/')">{{ t('crumb.home') }}</a>
          <span class="sep">/</span>
          <a @click="$router.push('/device')">{{ t('crumb.device') }}</a>
          <span class="sep">/</span>
          <span class="current">{{ t('crumb.door') }}</span>
        </div>

        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>{{ t('door.title') }}</h2>
              <p>{{ t('door.subtitle') }}</p>
            </div>
            <div class="header-actions">
              <button @click="refreshData" class="btn btn-primary">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 3"></path></svg>
                {{ refreshBtnLabel }}
              </button>
              <button @click="clearMessages" class="btn btn-warning">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"></circle><path d="M8 12h8"></path></svg>
                {{ clearBtnLabel }}
              </button>
            </div>
          </div>
        </div>

        <div class="status-card">
          <div class="status-row">
            <span :class="['status-tag', isConnected ? 'connected' : 'disconnected']">
              {{ isConnected ? t('common.connected') : t('common.disconnected') }}
            </span>
            <span class="status-text">{{ t('common.total_records', { n: messages.length }) }}</span>
          </div>
        </div>

        <div class="tab-switcher">
          <button v-for="tab in tabs" :key="tab.id" :class="['tab-btn', { active: activeTab === tab.id }]" @click="activeTab = tab.id">{{ tab.label }}</button>
        </div>

        <!-- 模块主页 -->
        <div v-if="activeTab === 'home'" class="module-content">
          <div class="data-cards">
            <div class="data-card">
              <div class="data-label">{{ t('door.lock_state') }}</div>
              <div class="data-value">{{ latestLockState }}</div>
              <div class="data-status">
                <span :class="['status-tag', latestLockState === t('door.locked') ? 'connected' : 'disconnected']">{{ latestLockState }}</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">{{ t('door.open_times') }}</div>
              <div class="data-value">{{ openCount }} <span class="unit">次</span></div>
              <div class="data-status">
                <span class="status-tag connected">{{ t('th.status_normal') }}</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">{{ t('door.latest_method') }}</div>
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
                <span>{{ t('door.ctrl_title') }}</span>
              </div>
              <p class="door-control-subtitle">{{ t('door.ctrl_subtitle') }}</p>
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
                  <div class="door-panel-label">{{ t('door.panel_open_label') }}</div>
                  <div class="door-panel-desc">{{ t('door.panel_open_desc') }}</div>
                  <button class="door-action-btn door-action-btn-open" @click="remoteOpen" :disabled="isSendingControl">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
                    <span>{{ t('door.panel_open_btn') }}</span>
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
                  <div class="door-panel-label">{{ t('door.panel_close_label') }}</div>
                  <div class="door-panel-desc">{{ t('door.panel_close_desc') }}</div>
                  <button class="door-action-btn door-action-btn-close" @click="remoteLock" :disabled="isSendingControl">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="11" width="10" height="9" rx="1"/><path d="M9 11V7a3 3 0 016 0v4"/></svg>
                    <span>{{ t('door.panel_close_btn') }}</span>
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
              <div class="door-feedback-title">{{ pendingCmd ? t('door.feedback_pending') : (controlSuccess ? t('door.feedback_success') : t('door.feedback_fail')) }}</div>
              <div class="door-feedback-message">{{ controlMessage }}</div>
              <div v-if="lastSentPayload && !pendingCmd" class="door-feedback-payload">
                <span>{{ t('door.feedback_sent') }}:</span><code>{{ lastSentPayload }}</code>
              </div>
            </div>
          </div>

          <div class="door-status-info">
            <svg class="door-status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>
            <div class="door-status-text">
              <div class="door-status-title">{{ t('door.status_ready_title') }}</div>
              <div class="door-status-desc">{{ t('door.status_ready_desc') }}</div>
            </div>
            <span :class="['door-status-badge', isConnected ? 'online' : 'offline']">
              {{ isConnected ? t('common.connected') : t('common.disconnected') }}
            </span>
          </div>

          <div v-if="messages.length === 0" class="empty-state">
            <p>{{ t('common.no_data') }}</p>
            <p class="empty-hint">{{ t('door.wait_event') }}</p>
          </div>
        </div>

        <!-- 原始消息 -->
        <div v-if="activeTab === 'raw'" class="module-content">
          <div v-if="messages.length === 0" class="empty-state">
            <p>{{ t('common.no_data') }}</p>
            <p class="empty-hint">{{ t('tab.wait_raw') }}</p>
          </div>
          <div v-else class="message-list-scroll">
            <div class="message-timeline">
              <div v-for="(msg, index) in messages.slice(0, 50)" :key="msg.id" class="timeline-item">
                <div class="timeline-dot"></div>
                <div class="timeline-content">
                  <div class="timeline-time">{{ msg.timestamp }}</div>
                  <div class="message-card">
                    <div class="message-meta"><span class="meta-item">{{ t('msg.index') }}: {{ index + 1 }}</span><span class="meta-item">{{ t('msg.module') }}: {{ t('msg.module_door') }}</span></div>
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
            <p>{{ t('common.no_data') }}</p>
            <p class="empty-hint">{{ t('tab.wait_parsed') }}</p>
          </div>
          <div v-else class="message-list-scroll">
            <table class="data-table">
              <thead><tr><th>{{ t('door.lock_state') }}</th><th>{{ t('door.latest_method') }}</th><th>{{ t('msg.module') }}</th><th>{{ t('msg.time') }}</th></tr></thead>
              <tbody>
                <tr v-for="item in displayMessages" :key="item._key">
                  <td><span :class="['status-tag', item.lockState === t('door.locked') ? 'connected' : 'disconnected']">{{ item.lockState }}</span></td>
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
      function t(key, params) { return window.I18N ? window.I18N.t(key, params) : key }

      const MODULE_ID = 'door'
      const messages = Vue.ref([])
      const isConnected = Vue.ref(window.deviceStateService ? window.deviceStateService.getOnline(MODULE_ID) : false)
      const activeTab = Vue.ref('home')
      const controlMessage = Vue.ref('')
      const controlSuccess = Vue.ref(true)
      const isSendingControl = Vue.ref(false)
      const lastSentPayload = Vue.ref('')
      const pendingCmd = Vue.ref(null)
      let responseTimer = null

      const refreshBtnLabel = Vue.computed(() => t('common.refresh'))
      const clearBtnLabel = Vue.computed(() => t('common.clear'))

      function handleMessage(event) {
        try {
          const msg = event;
          if (msg.type === 'history') {
            messages.value = msg.data.filter(m => m.module === MODULE_ID);
          } else if (msg.type === 'new' && msg.data.module === MODULE_ID) {
            messages.value.unshift(msg.data);
            if (messages.value.length > 50) messages.value.pop();
            try {
              const parsed = JSON.parse(msg.data.payload);
              if (pendingCmd.value) {
                const cmd = pendingCmd.value;
                const isDeviceResponse =
                  (parsed.cmd === cmd) ||
                  (parsed.type === cmd) ||
                  (parsed.event === cmd) ||
                  (parsed.action === cmd);
                if (isDeviceResponse) {
                  controlMessage.value = cmd === 'open' ? t('door.feedback_success_open') : t('door.feedback_success_lock');
                  controlSuccess.value = true;
                  pendingCmd.value = null;
                  isSendingControl.value = false;
                  if (responseTimer) { clearTimeout(responseTimer); responseTimer = null; }
                  setTimeout(() => { controlMessage.value = ''; }, 5000);
                  console.log(`[${MODULE_ID}] Device response received (cmd=${cmd})`);
                }
              }
            } catch (e) {}
          } else if (msg.type === 'status') {
            const online = msg.data[MODULE_ID] ? msg.data[MODULE_ID].online : false;
            isConnected.value = online;
            if (window.deviceStateService) {
              window.deviceStateService.setOnline(MODULE_ID, online);
            }
          } else if (msg.type === 'cleared') {
            messages.value = [];
          } else if (msg.type === 'door-control-result') {
            console.log(`[${MODULE_ID}] Control result (MQTT): ${msg.success ? 'success' : 'failed'} - ${msg.message}`);
            if (!msg.success) {
              controlMessage.value = msg.message || t('door.feedback_fail');
              controlSuccess.value = false;
              pendingCmd.value = null;
              isSendingControl.value = false;
              if (responseTimer) { clearTimeout(responseTimer); responseTimer = null; }
            } else {
              controlMessage.value = cmdMessageFor(msg.cmd);
              controlSuccess.value = true;
              lastSentPayload.value = `{"cmd": "${msg.cmd}", "value": ""}`;
            }
          }
        } catch (e) { console.error(`[${MODULE_ID}] Parse failed:`, e); }
      }

      function handleClose() {
        console.log(`[${MODULE_ID}] WebSocket disconnected`);
        isConnected.value = false;
      }

      function handleStateUpdated(msg) {
        if (msg.data.door) {
          const doorState = msg.data.door;
          if (doorState.open !== undefined) {
            controlMessage.value = doorState.open 
              ? t('door.feedback_success_open') 
              : t('door.feedback_success_lock');
            controlSuccess.value = true;
            setTimeout(() => { controlMessage.value = ''; }, 5000);
          }
        }
      }

      function cmdMessageFor(cmd) {
        const prefix = t('door.feedback_sent_open');
        const suffix = t('door.feedback_sent_lock');
        return cmd === 'open' ? prefix : suffix;
      }

      function handleOnlineChange(online) {
        isConnected.value = online;
      }

      Vue.onMounted(() => {
        window.webSocketService.connect();
        window.webSocketService.on('message', handleMessage);
        window.webSocketService.on('close', handleClose);
        window.webSocketService.on('state-updated', handleStateUpdated);
        if (window.deviceStateService) {
          isConnected.value = window.deviceStateService.getOnline(MODULE_ID);
          window.deviceStateService.on(MODULE_ID, 'online', handleOnlineChange);
        }
      });
      Vue.onBeforeUnmount(() => {
        window.webSocketService.off('message', handleMessage);
        window.webSocketService.off('close', handleClose);
        window.webSocketService.off('state-updated', handleStateUpdated);
        if (window.deviceStateService) {
          window.deviceStateService.off(MODULE_ID, 'online', handleOnlineChange);
        }
      });

      const tabs = [
        { id: 'home', label: t('tab.home') },
        { id: 'raw', label: t('tab.raw') },
        { id: 'parsed', label: t('tab.parsed') }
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
          if (isPureControlCommand(p)) return t('common.wait_data')
          if (p.type !== undefined) return p.type === 'open' ? t('door.unlocked') : p.type === 'close' ? t('door.locked') : p.type
          return p.lockState || p.state || '--'
        } catch (e) { return '--' }
      })
      const latestMethod = Vue.computed(() => {
        if (messages.value.length === 0) return '--'
        try {
          const p = JSON.parse(messages.value[0].payload)
          if (isPureControlCommand(p)) return '--'
          if (p.terminal !== undefined) return p.terminal
          return p.method || t('common.no_data')
        } catch (e) { return '--' }
      })
      const latestTime = Vue.computed(() => {
        if (messages.value.length === 0) return t('common.no_data')
        try { const p = JSON.parse(messages.value[0].payload); return p.time || messages.value[0].timestamp }
        catch (e) { return messages.value[0].timestamp }
      })

      const displayMessages = Vue.computed(function() {
        return messages.value.slice(0, 50).map(function(msg) {
          try {
            const p = JSON.parse(msg.payload)
            if (isPureControlCommand(p)) return null
            let lockState = t('door.user_unknown')
            let method = t('door.user_unknown')
            let user = t('msg.module_door')

            if (p.type !== undefined) {
              lockState = p.type === 'open' ? t('door.unlocked') : p.type === 'close' ? t('door.locked') : p.type
              if (p.terminal !== undefined) method = p.terminal
              else if (p.method !== undefined) method = p.method
            } else {
              lockState = p.lockState || p.state || t('door.locked')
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

      async function sendDoorCommand(cmd) {
        if (isSendingControl.value) return
        if (!window.webSocketService.isOpen()) {
          controlMessage.value = t('door.feedback_ws_offline')
          controlSuccess.value = false
          setTimeout(() => { controlMessage.value = '' }, 3000)
          return
        }

        if (!isConnected.value) {
          controlMessage.value = t('door.feedback_device_offline') || '设备无法连接'
          controlSuccess.value = false
          setTimeout(() => { controlMessage.value = '' }, 3000)
          return
        }

        isSendingControl.value = true
        pendingCmd.value = cmd
        const payload = `{"cmd": "${cmd}", "value": ""}`
        lastSentPayload.value = payload
        controlMessage.value = t('door.feedback_sent_' + cmd)
        controlSuccess.value = true

        console.log(`[${MODULE_ID}] ========================================`)
        console.log(`[${MODULE_ID}] Sending door control command`)
        console.log(`[${MODULE_ID}] Topic: door/access/event`)
        console.log(`[${MODULE_ID}] Data: ${payload}`)
        console.log(`[${MODULE_ID}] Action: ${cmd}`)
        console.log(`[${MODULE_ID}] ========================================`)

        try {
          // 🔐 使用加密通道发送门禁控制命令
          await window.sendSecuredMessage(window.webSocketService.ws, { type: 'door-control', cmd: cmd })
        } catch (e) {
          console.error(`[${MODULE_ID}] Send failed:`, e)
          controlMessage.value = t('door.feedback_fail')
          controlSuccess.value = false
          pendingCmd.value = null
          isSendingControl.value = false
          setTimeout(() => { controlMessage.value = '' }, 3000)
          return
        }

        if (responseTimer) clearTimeout(responseTimer)
        responseTimer = setTimeout(() => {
          if (pendingCmd.value === cmd) {
            console.log(`[${MODULE_ID}] Timeout: no device response within 10 seconds`)
            controlMessage.value = t('door.feedback_timeout')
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

      return { t, messages, isConnected, activeTab, tabs, openCount, latestLockState, latestMethod, latestTime, displayMessages, remoteOpen, remoteLock, refreshData, clearMessages, controlMessage, controlSuccess, isSendingControl, lastSentPayload, pendingCmd, refreshBtnLabel, clearBtnLabel }
    }
  }
  window.DoorModule = DoorModule
})()
