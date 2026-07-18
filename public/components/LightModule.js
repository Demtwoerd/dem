(function() {
  const LightModule = {
    template: `
      <div class="module-page">
        <div class="breadcrumb">
          <a @click="$router.push('/')">{{ t('crumb.home') }}</a>
          <span class="sep">/</span>
          <a @click="$router.push('/device')">{{ t('crumb.device') }}</a>
          <span class="sep">/</span>
          <span class="current">{{ t('crumb.light') }}</span>
        </div>

        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>{{ t('light.title') }}</h2>
              <p>{{ t('light.subtitle') }}</p>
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
              <div class="data-label">{{ t('light.state') }}</div>
              <div class="data-value">{{ latestLightState }}</div>
              <div class="data-status">
                <span :class="['status-tag', latestLightState === t('light.on') ? 'connected' : 'disconnected']">{{ latestLightState === t('light.on') ? t('light.on') : t('light.off') }}</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">{{ t('light.brightness') }}</div>
              <div class="data-value">{{ latestBrightness }} <span class="unit">%</span></div>
              <div class="data-status">
                <span :class="['status-tag', 'connected']">{{ t('th.status_normal') }}</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">{{ t('light.motion') }}</div>
              <div class="data-value">{{ latestMotion }}</div>
              <div class="data-status">
                <span class="status-tag connected">{{ latestMotion }}</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">{{ t('light.ambient') }}</div>
              <div class="data-value">{{ latestLux }} <span class="unit">lux</span></div>
              <div class="data-status">
                <span class="status-tag connected">{{ latestLightLevel }}</span>
              </div>
            </div>
          </div>

          <!-- 远程控制 -->
          <div class="control-section">
            <div class="control-title">{{ t('light.ctrl_title') }}</div>
            
            <div v-if="controlMessage" :class="['control-message', controlSuccess ? 'success' : 'error']">
              {{ controlMessage }}
            </div>
            
            <div class="control-row">
              <button :class="['btn', lightOn ? 'btn-success' : 'btn-default', { 'btn-loading': isSending }]" @click="toggleLight">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"></circle><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>
              {{ lightOn ? t('light.toggle_on') : t('light.toggle_off') }}
            </button>
            <button :class="['btn', 'btn-primary', { 'btn-loading': isSending }]" @click="setBrightness(50)">{{ t('light.set_brightness_50') }}
            </button>
            <button :class="['btn', 'btn-primary', { 'btn-loading': isSending }]" @click="setBrightness(100)">{{ t('light.set_brightness_100') }}
            </button>
          </div>
          </div>

          <div v-if="messages.length === 0" class="empty-state">
            <p>{{ t('common.no_data') }}</p>
            <p class="empty-hint">{{ t('common.wait_data') }}</p>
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
                    <div class="message-meta"><span class="meta-item">{{ t('msg.index') }}: {{ index + 1 }}</span><span class="meta-item">{{ t('msg.module') }}: {{ t('msg.module_light') }}</span></div>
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
              <thead><tr><th>{{ t('light.state') }}</th><th>{{ t('light.brightness') }}</th><th>{{ t('light.motion') }}</th><th>{{ t('light.ambient') }}</th><th>Delay</th><th>{{ t('msg.time') }}</th></tr></thead>
              <tbody>
                <tr v-for="item in displayMessages" :key="item._key">
                  <td><span :class="['status-tag', item.light === t('light.on') ? 'connected' : 'disconnected']">{{ item.light }}</span></td>
                  <td>{{ item.brightness }}</td>
                  <td>{{ item.motion }}</td>
                  <td>{{ item.lux }}</td>
                  <td>{{ item.delay }}</td>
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

      const MODULE_ID = 'light'
      const messages = Vue.ref([])
      const isConnected = Vue.ref(window.deviceStateService ? window.deviceStateService.getOnline(MODULE_ID) : false)
      const activeTab = Vue.ref('home')
      const lightOn = Vue.ref(false)
      const controlMessage = Vue.ref('')
      const controlSuccess = Vue.ref(true)
      const isSending = Vue.ref(false)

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
          } else if (msg.type === 'status') {
            const online = msg.data[MODULE_ID] ? msg.data[MODULE_ID].online : false;
            isConnected.value = online;
            if (window.deviceStateService) {
              window.deviceStateService.setOnline(MODULE_ID, online);
            }
          } else if (msg.type === 'cleared') {
            messages.value = [];
          } else if (msg.type === 'light-control-result') {
            console.log(`[${MODULE_ID}] 命令发送结果: ${msg.success ? '成功' : '失败'} - ${msg.message}`);
            controlMessage.value = msg.message;
            controlSuccess.value = msg.success;
            isSending.value = false;
            setTimeout(() => { controlMessage.value = ''; }, 3000);
          }
        } catch (e) { console.error(`[${MODULE_ID}] Parse failed:`, e); }
      }

      function handleClose() {
        console.log(`[${MODULE_ID}] WebSocket disconnected`);
        isConnected.value = false;
      }

      function handleOnlineChange(online) {
        isConnected.value = online;
      }

      function handleStateUpdated(msg) {
        if (msg.data.light) {
          const lightState = msg.data.light;
          if (lightState.on !== undefined) {
            lightOn.value = lightState.on;
          }
          if (lightState.brightness !== undefined) {
            const latestMsg = messages.value[0];
            if (latestMsg) {
              try {
                const p = JSON.parse(latestMsg.payload);
                p.brightness = lightState.brightness;
                latestMsg.payload = JSON.stringify(p);
              } catch (e) {
                console.error(`[${MODULE_ID}] 更新亮度失败:`, e);
              }
            }
          }
        }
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

      function getLatest(field, def) {
        if (messages.value.length === 0) return def
        try { const p = JSON.parse(messages.value[0].payload); return p[field] !== undefined ? p[field] : def }
        catch (e) { return def }
      }

      const latestLightState = Vue.computed(() => {
        if (messages.value.length === 0) return '--'
        try {
          const p = JSON.parse(messages.value[0].payload)
          if (p.state !== undefined) return p.state === 'ON' ? t('light.on') : p.state === 'OFF' ? t('light.off') : String(p.state)
          return p.light || '--'
        } catch (e) { return '--' }
      })
      const latestBrightness = Vue.computed(() => {
        if (messages.value.length === 0) return '--'
        try {
          const p = JSON.parse(messages.value[0].payload)
          if (p.r !== undefined && p.g !== undefined && p.b !== undefined) {
            const avg = Math.round((Number(p.r) + Number(p.g) + Number(p.b)) / 30)
            return avg > 0 ? avg : '--'
          }
          return p.brightness !== undefined ? p.brightness : '--'
        } catch (e) { return '--' }
      })
      const latestMotion = Vue.computed(() => {
        if (messages.value.length === 0) return t('light.motion_no')
        try {
          const p = JSON.parse(messages.value[0].payload)
          if (p.pir !== undefined) return p.pir === 'YES' ? t('light.motion_yes') : p.pir === 'NO' ? t('light.motion_no') : String(p.pir)
          return p.motion || t('light.motion_no')
        } catch (e) { return t('light.motion_no') }
      })
      const latestLux = Vue.computed(() => getLatest('lux', '--'))
      const latestLightLevel = Vue.computed(() => {
        if (messages.value.length === 0) return t('light.ambient_bright')
        try {
          const p = JSON.parse(messages.value[0].payload)
          if (p.light !== undefined) return p.light === 'BRIGHT' ? t('light.ambient_bright') : p.light === 'DARK' ? t('light.ambient_dark') : String(p.light)
          return p.lightLevel || t('light.ambient_bright')
        } catch (e) { return t('light.ambient_bright') }
      })

      const displayMessages = Vue.computed(function() {
        return messages.value.slice(0, 50).map(function(msg) {
          try {
            const p = JSON.parse(msg.payload)
            let light = p.state !== undefined ? (p.state === 'ON' ? t('light.on') : p.state === 'OFF' ? t('light.off') : String(p.state)) : (p.light || '--')
            let brightness = '--'
            if (p.r !== undefined && p.g !== undefined && p.b !== undefined) {
              brightness = Math.round((Number(p.r) + Number(p.g) + Number(p.b)) / 30) + ' %'
            } else if (p.brightness !== undefined) {
              brightness = p.brightness + ' %'
            }
            let motion = p.pir !== undefined ? (p.pir === 'YES' ? t('light.motion_yes') : p.pir === 'NO' ? t('light.motion_no') : String(p.pir)) : (p.motion || t('light.motion_no'))
            let lux = p.lux || '--'
            let delay = p.delay ? p.delay + 's' : '--'
            return { light: light, brightness: brightness, motion: motion, lux: lux, delay: delay, time: p.time || msg.timestamp, _key: msg.id }
          } catch (e) { return { light: '--', brightness: '--', motion: '--', lux: '--', delay: '--', time: msg.timestamp, _key: msg.id } }
        })
      })

      async function toggleLight() { 
        if (isSending.value) return;
        isSending.value = true;
        lightOn.value = !lightOn.value;
        const action = lightOn.value ? 'on' : 'off';
        try {
          await window.sendSecuredMessage(window.webSocketService.ws, {
            type: 'light-control',
            action: action
          });
        } catch (e) {
          console.error(`[${MODULE_ID}] 发送失败:`, e);
          controlMessage.value = '发送失败: ' + e.message;
          controlSuccess.value = false;
          isSending.value = false;
          setTimeout(() => { controlMessage.value = ''; }, 3000);
        }
      }

      async function setBrightness(val) { 
        if (isSending.value) return;
        isSending.value = true;
        try {
          await window.sendSecuredMessage(window.webSocketService.ws, {
            type: 'light-control',
            action: 'brightness',
            brightness: val
          });
        } catch (e) {
          console.error(`[${MODULE_ID}] 发送失败:`, e);
          controlMessage.value = '发送失败: ' + e.message;
          controlSuccess.value = false;
          isSending.value = false;
          setTimeout(() => { controlMessage.value = ''; }, 3000);
        }
      }

      function refreshData() { 
        window.webSocketService.send({ type: 'refresh', module: MODULE_ID });
      }

      function clearMessages() { 
        window.webSocketService.send({ type: 'clear' });
      }

      return { t, messages, isConnected, activeTab, tabs, lightOn, latestLightState, latestBrightness, latestMotion, latestLux, latestLightLevel, displayMessages, controlMessage, controlSuccess, isSending, toggleLight, setBrightness, refreshData, clearMessages, refreshBtnLabel, clearBtnLabel }
    }
  }
  window.LightModule = LightModule
})()
