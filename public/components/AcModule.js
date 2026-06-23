(function() {
  const AcModule = {
    template: `
      <div class="module-page">
        <div class="breadcrumb">
          <a @click="$router.push('/')">{{ t('crumb.home') }}</a>
          <span class="sep">/</span>
          <a @click="$router.push('/device')">{{ t('crumb.device') }}</a>
          <span class="sep">/</span>
          <span class="current">{{ t('crumb.ac') }}</span>
        </div>

        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>{{ t('ac.title') }}</h2>
              <p>{{ t('ac.subtitle') }}</p>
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
              <div class="data-label">{{ t('ac.power') }}</div>
              <div class="data-value">{{ latestPower }}</div>
              <div class="data-status">
                <span :class="['status-tag', latestPower === t('ac.power_on') ? 'connected' : 'disconnected']">{{ latestPower }}</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">{{ t('ac.target_temp') }}</div>
              <div class="data-value">{{ targetTemp }} <span class="unit">℃</span></div>
              <div class="data-status">
                <span class="status-tag connected">{{ t('ac.target_temp_badge') }}</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">{{ t('ac.mode') }}</div>
              <div class="data-value">{{ latestMode }}</div>
              <div class="data-status">
                <span class="status-tag connected">{{ latestMode }}</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">{{ t('ac.env_temp') }}</div>
              <div class="data-value">{{ envTemp }} <span class="unit">℃</span></div>
              <div class="data-status">
                <span class="status-tag connected">{{ t('th.status_normal') }}</span>
              </div>
            </div>
          </div>

          <!-- 远程控制 -->
          <div class="control-section">
            <div class="control-title">{{ t('light.ctrl_title') }}</div>
            <div class="control-row">
              <button :class="['btn', acPower ? 'btn-success' : 'btn-default']" @click="togglePower">
                {{ acPower ? t('ac.power_off') : t('ac.power_on') }}
              </button>
              <button :class="['btn', targetTemp === 24 ? 'btn-primary' : 'btn-default']" @click="setTemp(24)">24℃</button>
              <button :class="['btn', targetTemp === 26 ? 'btn-primary' : 'btn-default']" @click="setTemp(26)">26℃</button>
              <button :class="['btn', targetTemp === 28 ? 'btn-primary' : 'btn-default']" @click="setTemp(28)">28℃</button>
            </div>
            <div class="control-row">
              <button :class="['btn', targetMode === t('ac.mode_cool') ? 'btn-primary' : 'btn-default']" @click="setMode(t('ac.mode_cool'))">{{ t('ac.mode_cool') }}</button>
              <button :class="['btn', targetMode === t('ac.mode_heat') ? 'btn-primary' : 'btn-default']" @click="setMode(t('ac.mode_heat'))">{{ t('ac.mode_heat') }}</button>
              <button :class="['btn', targetMode === t('ac.mode_dry') ? 'btn-primary' : 'btn-default']" @click="setMode(t('ac.mode_dry'))">{{ t('ac.mode_dry') }}</button>
              <button :class="['btn', targetMode === t('ac.mode_fan') ? 'btn-primary' : 'btn-default']" @click="setMode(t('ac.mode_fan'))">{{ t('ac.mode_fan') }}</button>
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
                    <div class="message-meta"><span class="meta-item">{{ t('msg.index') }}: {{ index + 1 }}</span><span class="meta-item">{{ t('msg.module') }}: {{ t('msg.module_ac') }}</span></div>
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
              <thead><tr><th>{{ t('ac.power') }}</th><th>{{ t('ac.target_temp') }}</th><th>{{ t('ac.mode') }}</th><th>{{ t('ac.env_temp') }}</th><th>{{ t('msg.time') }}</th></tr></thead>
              <tbody>
                <tr v-for="item in displayMessages" :key="item._key">
                  <td><span :class="['status-tag', item.power === t('ac.power_on') ? 'connected' : 'disconnected']">{{ item.power }}</span></td>
                  <td>{{ item.targetTemp }}</td>
                  <td>{{ item.mode }}</td>
                  <td>{{ item.envTemp }}</td>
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

      const MODULE_ID = 'ac'
      const messages = Vue.ref([])
      const isConnected = Vue.ref(false)
      const activeTab = Vue.ref('home')
      const acPower = Vue.ref(false)
      const targetTemp = Vue.ref(26)
      const targetMode = Vue.ref(t('ac.mode_cool'))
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

      const latestPower = Vue.computed(() => getLatest('power', '--'))
      const latestMode = Vue.computed(() => getLatest('mode', '--'))
      const envTemp = Vue.computed(() => getLatest('envTemp', '--'))

      const displayMessages = Vue.computed(function() {
        return messages.value.slice(0, 50).map(function(msg) {
          try {
            const p = JSON.parse(msg.payload)
            return { power: p.power || '--', targetTemp: p.targetTemp ? p.targetTemp + ' ℃' : '--', mode: p.mode || '--', envTemp: p.envTemp ? p.envTemp + ' ℃' : '--', time: p.time || msg.timestamp, _key: msg.id }
          } catch (e) { return { power: '--', targetTemp: '--', mode: '--', envTemp: '--', time: msg.timestamp, _key: msg.id } }
        })
      })

      function togglePower() { acPower.value = !acPower.value; console.log('Toggle AC power:', acPower.value) }
      function setTemp(t_val) { targetTemp.value = t_val; console.log('Set temp:', t_val) }
      function setMode(m) { targetMode.value = m; console.log('Set mode:', m) }
      function refreshData() { console.log('Refresh AC data') }
      function clearMessages() { messages.value = [] }

      return { t, messages, isConnected, activeTab, tabs, acPower, targetTemp, targetMode, latestPower, latestMode, envTemp, displayMessages, togglePower, setTemp, setMode, refreshData, clearMessages, refreshBtnLabel, clearBtnLabel }
    }
  }
  window.AcModule = AcModule
})()
