(function() {
  const AcModule = {
    template: `
      <div class="module-page">
        <div class="breadcrumb">
          <a @click="$router.push('/')">首页</a>
          <span class="sep">/</span>
          <a @click="$router.push('/device')">设备控制</a>
          <span class="sep">/</span>
          <span class="current">智能空调</span>
        </div>

        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>智能空调</h2>
              <p>实时监测空调运行状态，支持远程设置温度与运行模式</p>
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
            <span class="status-text">共 {{ messages.length }} 条数据记录</span>
          </div>
        </div>

        <div class="tab-switcher">
          <button v-for="tab in tabs" :key="tab.id" :class="['tab-btn', { active: activeTab === tab.id }]" @click="activeTab = tab.id">{{ tab.label }}</button>
        </div>

        <!-- 模块主页 -->
        <div v-if="activeTab === 'home'" class="module-content">
          <div class="data-cards">
            <div class="data-card">
              <div class="data-label">开关机状态</div>
              <div class="data-value">{{ latestPower }}</div>
              <div class="data-status">
                <span :class="['status-tag', latestPower === '开机' ? 'connected' : 'disconnected']">{{ latestPower }}</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">设定温度</div>
              <div class="data-value">{{ targetTemp }} <span class="unit">℃</span></div>
              <div class="data-status">
                <span class="status-tag connected">目标温度</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">运行模式</div>
              <div class="data-value">{{ latestMode }}</div>
              <div class="data-status">
                <span class="status-tag connected">{{ latestMode }}</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">环境温度</div>
              <div class="data-value">{{ envTemp }} <span class="unit">℃</span></div>
              <div class="data-status">
                <span class="status-tag connected">实时</span>
              </div>
            </div>
          </div>

          <!-- 远程控制 -->
          <div class="control-section">
            <div class="control-title">远程控制</div>
            <div class="control-row">
              <button :class="['btn', acPower ? 'btn-success' : 'btn-default']" @click="togglePower">
                {{ acPower ? '关机' : '开机' }}
              </button>
              <button :class="['btn', targetTemp === 24 ? 'btn-primary' : 'btn-default']" @click="setTemp(24)">24℃</button>
              <button :class="['btn', targetTemp === 26 ? 'btn-primary' : 'btn-default']" @click="setTemp(26)">26℃</button>
              <button :class="['btn', targetTemp === 28 ? 'btn-primary' : 'btn-default']" @click="setTemp(28)">28℃</button>
            </div>
            <div class="control-row">
              <button :class="['btn', targetMode === '制冷' ? 'btn-primary' : 'btn-default']" @click="setMode('制冷')">制冷</button>
              <button :class="['btn', targetMode === '制热' ? 'btn-primary' : 'btn-default']" @click="setMode('制热')">制热</button>
              <button :class="['btn', targetMode === '除湿' ? 'btn-primary' : 'btn-default']" @click="setMode('除湿')">除湿</button>
              <button :class="['btn', targetMode === '送风' ? 'btn-primary' : 'btn-default']" @click="setMode('送风')">送风</button>
            </div>
          </div>

          <div v-if="messages.length === 0" class="empty-state">
            <p>暂无数据</p>
            <p class="empty-hint">等待空调数据推送...</p>
          </div>
        </div>

        <!-- 原始消息 -->
        <div v-if="activeTab === 'raw'" class="module-content">
          <div v-if="messages.length === 0" class="empty-state">
            <p>暂无消息</p>
            <p class="empty-hint">等待空调原始消息推送...</p>
          </div>
          <div v-else class="message-list-scroll">
            <div class="message-timeline">
              <div v-for="(msg, index) in messages.slice(0, 50)" :key="msg.id" class="timeline-item">
                <div class="timeline-dot"></div>
                <div class="timeline-content">
                  <div class="timeline-time">{{ msg.timestamp }}</div>
                  <div class="message-card">
                    <div class="message-meta"><span class="meta-item">序号: {{ index + 1 }}</span><span class="meta-item">模块: 空调</span></div>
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
            <p class="empty-hint">等待空调解析数据推送...</p>
          </div>
          <div v-else class="message-list-scroll">
            <table class="data-table">
              <thead><tr><th>开关机</th><th>设定温度</th><th>运行模式</th><th>环境温度</th><th>时间</th></tr></thead>
              <tbody>
                <tr v-for="item in displayMessages" :key="item._key">
                  <td><span :class="['status-tag', item.power === '开机' ? 'connected' : 'disconnected']">{{ item.power }}</span></td>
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
      const MODULE_ID = 'ac'
      const messages = Vue.ref([])
      const isConnected = Vue.ref(false)
      const activeTab = Vue.ref('home')
      const acPower = Vue.ref(false)
      const targetTemp = Vue.ref(26)
      const targetMode = Vue.ref('制冷')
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
      function setTemp(t) { targetTemp.value = t; console.log('Set temp:', t) }
      function setMode(m) { targetMode.value = m; console.log('Set mode:', m) }
      function refreshData() { console.log('Refresh AC data') }
      function clearMessages() { messages.value = [] }

      return { messages, isConnected, activeTab, tabs, acPower, targetTemp, targetMode, latestPower, latestMode, envTemp, displayMessages, togglePower, setTemp, setMode, refreshData, clearMessages }
    }
  }
  window.AcModule = AcModule
})()
