(function() {
  const LightModule = {
    template: `
      <div class="module-page">
        <div class="breadcrumb">
          <a @click="$router.push('/')">首页</a>
          <span class="sep">/</span>
          <a @click="$router.push('/device')">设备控制</a>
          <span class="sep">/</span>
          <span class="current">智能感应灯</span>
        </div>

        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>智能感应灯</h2>
              <p>人体感应 + 环境光线，智能控制灯光开关与亮度</p>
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
              <div class="data-label">灯光状态</div>
              <div class="data-value">{{ latestLightState }}</div>
              <div class="data-status">
                <span :class="['status-tag', latestLightState === '开启' ? 'connected' : 'disconnected']">{{ latestLightState === '开启' ? '已开灯' : '已关灯' }}</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">亮度占比</div>
              <div class="data-value">{{ latestBrightness }} <span class="unit">%</span></div>
              <div class="data-status">
                <span :class="['status-tag', 'connected']">当前</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">人体感应</div>
              <div class="data-value">{{ latestMotion }}</div>
              <div class="data-status">
                <span class="status-tag connected">{{ latestMotion }}</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">环境光线</div>
              <div class="data-value">{{ latestLux }} <span class="unit">lux</span></div>
              <div class="data-status">
                <span class="status-tag connected">{{ latestLightLevel }}</span>
              </div>
            </div>
          </div>

          <!-- 远程控制 -->
          <div class="control-section">
            <div class="control-title">远程控制</div>
            <div class="control-row">
              <button :class="['btn', lightOn ? 'btn-success' : 'btn-default']" @click="toggleLight">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"></circle><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>
              {{ lightOn ? '关闭灯光' : '开启灯光' }}
            </button>
            <button class="btn btn-primary" @click="setBrightness(50)">设置亮度 50%
            </button>
            <button class="btn btn-primary" @click="setBrightness(100)">设置亮度 100%
            </button>
          </div>
          </div>

          <div v-if="messages.length === 0" class="empty-state">
            <p>暂无数据</p>
            <p class="empty-hint">等待感应灯数据推送...</p>
          </div>
        </div>

        <!-- 原始消息 -->
        <div v-if="activeTab === 'raw'" class="module-content">
          <div v-if="messages.length === 0" class="empty-state">
            <p>暂无消息</p>
            <p class="empty-hint">等待感应灯原始消息推送...</p>
          </div>
          <div v-else class="message-list-scroll">
            <div class="message-timeline">
              <div v-for="(msg, index) in messages.slice(0, 50)" :key="msg.id" class="timeline-item">
                <div class="timeline-dot"></div>
                <div class="timeline-content">
                  <div class="timeline-time">{{ msg.timestamp }}</div>
                  <div class="message-card">
                    <div class="message-meta"><span class="meta-item">序号: {{ index + 1 }}</span><span class="meta-item">模块: 智能灯</span></div>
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
            <p class="empty-hint">等待感应灯解析数据推送...</p>
          </div>
          <div v-else class="message-list-scroll">
            <table class="data-table">
              <thead><tr><th>灯光</th><th>亮度</th><th>人体感应</th><th>环境光线</th><th>延时</th><th>时间</th></tr></thead>
              <tbody>
                <tr v-for="item in displayMessages" :key="item._key">
                  <td><span :class="['status-tag', item.light === '开启' ? 'connected' : 'disconnected']">{{ item.light }}</span></td>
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
      const MODULE_ID = 'light'
      const messages = Vue.ref([])
      const isConnected = Vue.ref(false)
      const activeTab = Vue.ref('home')
      const lightOn = Vue.ref(false)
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

      const latestLightState = Vue.computed(() => {
        if (messages.value.length === 0) return '--'
        try {
          const p = JSON.parse(messages.value[0].payload)
          if (p.state !== undefined) return p.state === 'ON' ? '开启' : p.state === 'OFF' ? '关闭' : String(p.state)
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
        if (messages.value.length === 0) return '无人'
        try {
          const p = JSON.parse(messages.value[0].payload)
          if (p.pir !== undefined) return p.pir === 'YES' ? '有人' : p.pir === 'NO' ? '无人' : String(p.pir)
          return p.motion || '无人'
        } catch (e) { return '无人' }
      })
      const latestLux = Vue.computed(() => getLatest('lux', '--'))
      const latestLightLevel = Vue.computed(() => {
        if (messages.value.length === 0) return '适中'
        try {
          const p = JSON.parse(messages.value[0].payload)
          if (p.light !== undefined) return p.light === 'BRIGHT' ? '明亮' : p.light === 'DARK' ? '昏暗' : String(p.light)
          return p.lightLevel || '适中'
        } catch (e) { return '适中' }
      })

      const displayMessages = Vue.computed(function() {
        return messages.value.slice(0, 50).map(function(msg) {
          try {
            const p = JSON.parse(msg.payload)
            let light = p.state !== undefined ? (p.state === 'ON' ? '开启' : p.state === 'OFF' ? '关闭' : String(p.state)) : (p.light || '--')
            let brightness = '--'
            if (p.r !== undefined && p.g !== undefined && p.b !== undefined) {
              brightness = Math.round((Number(p.r) + Number(p.g) + Number(p.b)) / 30) + ' %'
            } else if (p.brightness !== undefined) {
              brightness = p.brightness + ' %'
            }
            let motion = p.pir !== undefined ? (p.pir === 'YES' ? '有人' : p.pir === 'NO' ? '无人' : String(p.pir)) : (p.motion || '无人')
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

      return { messages, isConnected, activeTab, tabs, lightOn, latestLightState, latestBrightness, latestMotion, latestLux, latestLightLevel, displayMessages, toggleLight, setBrightness, refreshData, clearMessages }
    }
  }
  window.LightModule = LightModule
})()
