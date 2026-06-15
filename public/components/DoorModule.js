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
            <div class="control-row">
              <button class="btn btn-success" @click="remoteOpen">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 12h8M12 8v8"></path><rect x="6" y="10" width="12" height="4" rx="1" stroke="currentColor" stroke-width="2"></rect></svg>
                远程开门
              </button>
              <button class="btn btn-primary" @click="remoteLock">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="10" width="10" height="10" rx="1" stroke="currentColor" stroke-width="2"></rect><path d="M9 10V7a3 3 0 016 0v3"></path></svg>
                远程锁定
              </button>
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

      const openCount = Vue.computed(() => messages.value.length)
      const latestLockState = Vue.computed(() => {
        if (messages.value.length === 0) return '--'
        try { const p = JSON.parse(messages.value[0].payload); return p.lockState || p.state || '已锁定' }
        catch (e) { return '--' }
      })
      const latestMethod = Vue.computed(() => {
        if (messages.value.length === 0) return '--'
        try { const p = JSON.parse(messages.value[0].payload); return p.method || '无记录' }
        catch (e) { return '--' }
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
            return { lockState: p.lockState || p.state || '已锁定', method: p.method || '未知', user: p.user || '未知', time: p.time || msg.timestamp, _key: msg.id }
          } catch (e) { return { lockState: '--', method: '--', user: '--', time: msg.timestamp, _key: msg.id } }
        })
      })

      function remoteOpen() { console.log('Remote: open door') }
      function remoteLock() { console.log('Remote: lock door') }
      function refreshData() { console.log('Refresh door data') }
      function clearMessages() { messages.value = [] }

      return { messages, isConnected, activeTab, tabs, openCount, latestLockState, latestMethod, latestTime, displayMessages, remoteOpen, remoteLock, refreshData, clearMessages }
    }
  }
  window.DoorModule = DoorModule
})()
