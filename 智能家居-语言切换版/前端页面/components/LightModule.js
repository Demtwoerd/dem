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
            <div class="control-row">
              <button :class="['btn', lightOn ? 'btn-success' : 'btn-default']" @click="toggleLight">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"></circle><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>
              {{ lightOn ? t('light.toggle_on') : t('light.toggle_off') }}
            </button>
            <button class="btn btn-primary" @click="setBrightness(50)">{{ t('light.set_brightness_50') }}
            </button>
            <button class="btn btn-primary" @click="setBrightness(100)">{{ t('light.set_brightness_100') }}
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
      const isConnected = Vue.ref(false)
      const activeTab = Vue.ref('home')
      const lightOn = Vue.ref(false)
      let ws = null

      const refreshBtnLabel = Vue.computed(() => {
        const raw = t('common.loading')
        return raw.indexOf('...') > 0 ? raw.split('...')[0] + '数据' : raw
      })
      const clearBtnLabel = Vue.computed(() => {
        const raw = t('common.loading')
        return raw.indexOf('...') > 0 ? raw.split('...')[0] + '历史数据' : raw
      })

      function connectWebSocket() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        ws = new WebSocket(`${protocol}//${window.location.host}`);
        ws.onopen = () => { console.log(`[${MODULE_ID}] WebSocket connected`); };
        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === 'history') {
              messages.value = msg.data.filter(m => m.module === MODULE_ID);
            } else if (msg.type === 'new' && msg.data.module === MODULE_ID) {
              messages.value.unshift(msg.data);
              if (messages.value.length > 50) messages.value.pop();
            } else if (msg.type === 'status') {
              isConnected.value = msg.data[MODULE_ID] ? msg.data[MODULE_ID].online : false;
            } else if (msg.type === 'cleared') {
              messages.value = [];
            }
          } catch (e) { console.error(`[${MODULE_ID}] Parse failed:`, e); }
        };
        ws.onclose = () => {
          console.log(`[${MODULE_ID}] WebSocket disconnected, reconnecting in 3s...`);
          isConnected.value = false;
          setTimeout(connectWebSocket, 3000);
        };
        ws.onerror = (err) => { console.error(`[${MODULE_ID}] WebSocket error:`, err); };
      }

      Vue.onMounted(() => { connectWebSocket(); });
      Vue.onBeforeUnmount(() => { if (ws) { ws.close(); ws = null; } });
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

      function toggleLight() { lightOn.value = !lightOn.value; console.log('Toggle light:', lightOn.value) }
      function setBrightness(val) { console.log('Set brightness:', val) }
      function refreshData() { console.log('Refresh light data') }
      function clearMessages() { messages.value = [] }

      return { t, messages, isConnected, activeTab, tabs, lightOn, latestLightState, latestBrightness, latestMotion, latestLux, latestLightLevel, displayMessages, toggleLight, setBrightness, refreshData, clearMessages, refreshBtnLabel, clearBtnLabel }
    }
  }
  window.LightModule = LightModule
})()
