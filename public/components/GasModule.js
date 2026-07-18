(function() {
  const GasModule = {
    template: `
      <div class="module-page">
        <div class="breadcrumb">
          <a @click="$router.push('/')">{{ t('crumb.home') }}</a>
          <span class="sep">/</span>
          <a @click="$router.push('/device')">{{ t('crumb.device') }}</a>
          <span class="sep">/</span>
          <span class="current">{{ t('crumb.gas') }}</span>
        </div>

        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>{{ t('gas.title') }}</h2>
              <p>{{ t('gas.subtitle') }}</p>
            </div>
            <div class="header-actions">
              <button @click="refreshData" class="btn btn-primary">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <path d="M12 7v5l3 3" stroke-linecap="round" stroke-linejoin="round"></path>
                </svg>
                {{ refreshBtnLabel }}
              </button>
              <button @click="clearMessages" class="btn btn-warning">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="9"></circle>
                  <path d="M8 12h8" stroke-linecap="round"></path>
                </svg>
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
          <button
            v-for="tab in tabs"
            :key="tab.id"
            :class="['tab-btn', { active: activeTab === tab.id }]"
            @click="activeTab = tab.id"
          >{{ tab.label }}</button>
        </div>

        <!-- 模块主页 -->
        <div v-if="activeTab === 'home'" class="module-content">
          <div class="data-cards">
            <div class="data-card">
              <div class="data-label">{{ t('gas.adc') }}</div>
              <div class="data-value">{{ latestAdc }} <span class="unit"></span></div>
              <div class="data-status">
                <span :class="['status-tag', 'connected']">{{ t('th.status_normal') }}</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">{{ t('gas.concentration') }}</div>
              <div class="data-value">{{ latestConcentration }}</div>
              <div class="data-status">
                <span :class="['status-tag', latestAlarm === t('gas.level_alarm') ? 'disconnected' : 'connected']">
                  {{ latestAlarm }}
                </span>
              </div>
            </div>
          </div>

          <div v-if="messages.length === 0" class="empty-state">
            <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs><linearGradient id="gasG" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#E8C4C4"></stop><stop offset="100%" stop-color="#F7B8A8"></stop></linearGradient></defs>
              <circle cx="32" cy="32" r="28" stroke="url(#gasG)" stroke-width="2.5" fill="url(#gasG)" fill-opacity="0.1"></circle>
              <path d="M18 30c2-4 10-4 12 0" fill="url(#gasG)" fill-opacity="0.2" stroke="url(#gasG)" stroke-width="2.5"></path>
              <circle cx="32" cy="18" r="2.5" fill="url(#gasG)"></circle>
            </svg>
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
                    <div class="message-meta">
                      <span class="meta-item">{{ t('msg.index') }}: {{ index + 1 }}</span>
                      <span class="meta-item">{{ t('msg.module') }}: {{ t('msg.module_gas') }}</span>
                    </div>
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
              <thead>
                <tr><th>{{ t('gas.adc') }}</th><th>{{ t('gas.concentration') }}</th><th>{{ t('gas.alarm') }}</th><th>{{ t('msg.time') }}</th></tr>
              </thead>
              <tbody>
                <tr v-for="item in displayMessages" :key="item._key">
                  <td>{{ item.adc }}</td>
                  <td>{{ item.concentration }}</td>
                  <td>
                    <span :class="['status-tag', item.alarm === t('gas.level_alarm') ? 'disconnected' : 'connected']">{{ item.alarm }}</span>
                  </td>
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

      const MODULE_ID = 'gas'
      const messages = Vue.ref([])
      const isConnected = Vue.ref(window.deviceStateService ? window.deviceStateService.getOnline(MODULE_ID) : false)
      const activeTab = Vue.ref('home')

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

      Vue.onMounted(() => {
        window.webSocketService.connect();
        window.webSocketService.on('message', handleMessage);
        window.webSocketService.on('close', handleClose);
        if (window.deviceStateService) {
          isConnected.value = window.deviceStateService.getOnline(MODULE_ID);
          window.deviceStateService.on(MODULE_ID, 'online', handleOnlineChange);
        }
      });
      Vue.onBeforeUnmount(() => {
        window.webSocketService.off('message', handleMessage);
        window.webSocketService.off('close', handleClose);
        if (window.deviceStateService) {
          window.deviceStateService.off(MODULE_ID, 'online', handleOnlineChange);
        }
      });
      const tabs = [
        { id: 'home', label: t('tab.home') },
        { id: 'raw', label: t('tab.raw') },
        { id: 'parsed', label: t('tab.parsed') }
      ]

      const latestAdc = Vue.computed(function() {
        if (messages.value.length === 0) return '--'
        try {
          const p = JSON.parse(messages.value[0].payload)
          return p.adc !== undefined ? p.adc : (p.gas !== undefined ? p.gas : '--')
        }
        catch (e) { return '--' }
      })

      const latestConcentration = Vue.computed(function() {
        if (messages.value.length === 0) return '--'
        try {
          const p = JSON.parse(messages.value[0].payload)
          return p.concentration || (p.gas !== undefined ? p.gas : (p.status || '--'))
        }
        catch (e) { return '--' }
      })

      const latestAlarm = Vue.computed(function() {
        if (messages.value.length === 0) return t('gas.level_normal')
        try {
          const p = JSON.parse(messages.value[0].payload)
          if (p.level !== undefined) return p.level === 'WARN' ? t('gas.level_warn') : p.level === 'ALARM' ? t('gas.level_alarm') : p.level === 'NORMAL' || p.level === 'OK' ? t('gas.level_normal') : String(p.level)
          return p.alarm || t('gas.level_normal')
        }
        catch (e) { return t('gas.level_normal') }
      })

      const displayMessages = Vue.computed(function() {
        return messages.value.slice(0, 50).map(function(msg) {
          try {
            const p = JSON.parse(msg.payload)
            const adc = p.adc !== undefined ? p.adc : (p.gas !== undefined ? p.gas : '--')
            const concentration = p.concentration || (p.gas !== undefined ? p.gas : t('gas.level_normal'))
            let alarm = t('gas.level_normal')
            if (p.level !== undefined) {
              alarm = p.level === 'WARN' ? t('gas.level_warn') : p.level === 'ALARM' ? t('gas.level_alarm') : p.level === 'NORMAL' || p.level === 'OK' ? t('gas.level_normal') : String(p.level)
            } else if (p.alarm !== undefined) {
              alarm = p.alarm
            }
            return { adc: adc, concentration: concentration, alarm: alarm, time: p.time || msg.timestamp, _key: msg.id }
          } catch (e) {
            return { adc: '--', concentration: '--', alarm: t('common.unknown'), time: msg.timestamp, _key: msg.id }
          }
        })
      })

      function refreshData() { 
        window.webSocketService.send({ type: 'refresh', module: MODULE_ID });
      }

      function clearMessages() { 
        window.webSocketService.send({ type: 'clear' });
      }

      return { t, messages, isConnected, activeTab, tabs, latestAdc, latestConcentration, latestAlarm, displayMessages, refreshData, clearMessages, refreshBtnLabel, clearBtnLabel }
    }
  }
  window.GasModule = GasModule
})()
