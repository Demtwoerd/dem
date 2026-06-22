(function() {
  const GasModule = {
    template: `
      <div class="module-page">
        <div class="breadcrumb">
          <a @click="$router.push('/')">首页</a>
          <span class="sep">/</span>
          <a @click="$router.push('/device')">设备控制</a>
          <span class="sep">/</span>
          <span class="current">可燃气体检测</span>
        </div>

        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>可燃气体检测</h2>
              <p>通过 MQ-2 传感器采集环境可燃气体浓度，实时报警监测</p>
            </div>
            <div class="header-actions">
              <button @click="refreshData" class="btn btn-primary">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <path d="M12 7v5l3 3" stroke-linecap="round" stroke-linejoin="round"></path>
                </svg>
                刷新数据
              </button>
              <button @click="clearMessages" class="btn btn-warning">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <path d="M8 12h8" stroke-linecap="round"></path>
                </svg>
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
            <span class="status-text">共 {{ messages.length }} 条数据记录</span>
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
              <div class="data-label">ADC 采样值</div>
              <div class="data-value">{{ latestAdc }} <span class="unit"></span></div>
              <div class="data-status">
                <span :class="['status-tag', 'connected']">实时</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">气体浓度</div>
              <div class="data-value">{{ latestConcentration }}</div>
              <div class="data-status">
                <span :class="['status-tag', latestAlarm === '报警' ? 'disconnected' : 'connected']">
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
            <p>暂无数据</p>
            <p class="empty-hint">等待 MQ-2 传感器数据推送...</p>
          </div>
        </div>

        <!-- 原始消息 -->
        <div v-if="activeTab === 'raw'" class="module-content">
          <div v-if="messages.length === 0" class="empty-state">
            <p>暂无消息</p>
            <p class="empty-hint">等待气体传感器原始消息推送...</p>
          </div>
          <div v-else class="message-list-scroll">
            <div class="message-timeline">
              <div v-for="(msg, index) in messages.slice(0, 50)" :key="msg.id" class="timeline-item">
                <div class="timeline-dot"></div>
                <div class="timeline-content">
                  <div class="timeline-time">{{ msg.timestamp }}</div>
                  <div class="message-card">
                    <div class="message-meta">
                      <span class="meta-item">序号: {{ index + 1 }}</span>
                      <span class="meta-item">模块: 可燃气体</span>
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
            <p>暂无数据</p>
            <p class="empty-hint">等待气体传感器解析数据推送...</p>
          </div>
          <div v-else class="message-list-scroll">
            <table class="data-table">
              <thead>
                <tr><th>ADC采样值</th><th>气体浓度</th><th>报警状态</th><th>时间</th></tr>
              </thead>
              <tbody>
                <tr v-for="item in displayMessages" :key="item._key">
                  <td>{{ item.adc }}</td>
                  <td>{{ item.concentration }}</td>
                  <td>
                    <span :class="['status-tag', item.alarm === '报警' ? 'disconnected' : 'connected']">{{ item.alarm }}</span>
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
      const MODULE_ID = 'gas'
      const messages = Vue.ref([])
      const isConnected = Vue.ref(false)
      const activeTab = Vue.ref('home')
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
            } else if (msg.type === 'status') {
              isConnected.value = msg.data[MODULE_ID] ? msg.data[MODULE_ID].online : false;
            } else if (msg.type === 'cleared') {
              messages.value = [];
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
        if (messages.value.length === 0) return '正常'
        try {
          const p = JSON.parse(messages.value[0].payload)
          if (p.level !== undefined) return p.level === 'WARN' ? '警告' : p.level === 'ALARM' ? '报警' : p.level === 'NORMAL' || p.level === 'OK' ? '正常' : String(p.level)
          return p.alarm || '正常'
        }
        catch (e) { return '正常' }
      })

      const displayMessages = Vue.computed(function() {
        return messages.value.slice(0, 50).map(function(msg) {
          try {
            const p = JSON.parse(msg.payload)
            const adc = p.adc !== undefined ? p.adc : (p.gas !== undefined ? p.gas : '--')
            const concentration = p.concentration || (p.gas !== undefined ? p.gas : '正常')
            let alarm = '正常'
            if (p.level !== undefined) {
              alarm = p.level === 'WARN' ? '警告' : p.level === 'ALARM' ? '报警' : p.level === 'NORMAL' || p.level === 'OK' ? '正常' : String(p.level)
            } else if (p.alarm !== undefined) {
              alarm = p.alarm
            }
            return { adc: adc, concentration: concentration, alarm: alarm, time: p.time || msg.timestamp, _key: msg.id }
          } catch (e) {
            return { adc: '--', concentration: '--', alarm: '异常', time: msg.timestamp, _key: msg.id }
          }
        })
      })

      function refreshData() { console.log('Refresh gas data') }
      function clearMessages() { messages.value = [] }

      return { messages, isConnected, activeTab, tabs, latestAdc, latestConcentration, latestAlarm, displayMessages, refreshData, clearMessages }
    }
  }
  window.GasModule = GasModule
})()
