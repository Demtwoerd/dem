const { createApp, ref, computed, onMounted, onUnmounted } = Vue
const { createRouter, createWebHistory } = VueRouter

const RawMessages = {
  template: `
    <div>
      <div class="top-bar">
        <div>
          <h2>原始MQTT消息</h2>
          <span :class="['status-badge', statusClass]">{{ statusText }}</span>
        </div>
        <div class="btn-group">
          <button 
            v-if="isConnected" 
            class="btn btn-warning" 
            @click="disconnect"
          >
            🔌 断开连接
          </button>
          <button 
            v-else 
            class="btn btn-success" 
            @click="reconnect"
          >
            🔗 恢复连接
          </button>
          <button class="btn btn-danger" @click="clearMessages">
            🗑️ 一键清除历史消息
          </button>
        </div>
      </div>
      
      <div class="message-list">
        <div v-if="messages.length === 0" class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          <p>等待接收消息...</p>
          <p style="font-size: 12px; margin-top: 5px;">MQTT主题: class/iot26/checkin</p>
        </div>
        
        <div v-for="msg in reversedMessages" :key="msg.id" class="message-item">
          <div class="meta">
            <span>{{ msg.topic }}</span>
            <span>{{ msg.timestamp }}</span>
          </div>
          <div class="payload">{{ msg.payload }}</div>
        </div>
      </div>
    </div>
  `,
  setup() {
    const messages = ref([])
    const statusText = ref('连接中...')
    const statusClass = ref('status-disconnected')
    const isConnected = ref(false)
    let ws = null
    let autoReconnectTimer = null

    const reversedMessages = computed(() => {
      return [...messages.value].reverse()
    })

    function initWebSocket() {
      ws = new WebSocket(`ws://${window.location.host}`)
      
      ws.onopen = () => {
        statusText.value = '已连接'
        statusClass.value = 'status-connected'
        isConnected.value = true
      }
      
      ws.onmessage = (event) => {
        const data = JSON.parse(event.data)
        if (data.type === 'history') {
          messages.value = data.data
        } else if (data.type === 'new') {
          messages.value.push(data.data)
        } else if (data.type === 'cleared') {
          messages.value = []
        }
      }
      
      ws.onclose = () => {
        statusText.value = '已断开'
        statusClass.value = 'status-disconnected'
        isConnected.value = false
      }
      
      ws.onerror = () => {
        statusText.value = '连接错误'
        statusClass.value = 'status-disconnected'
        isConnected.value = false
      }
    }

    function disconnect() {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close(1000, '手动断开')
      }
      isConnected.value = false
      statusText.value = '已断开'
      statusClass.value = 'status-disconnected'
    }

    function reconnect() {
      if (ws) {
        ws.close()
      }
      statusText.value = '连接中...'
      statusClass.value = 'status-disconnected'
      isConnected.value = false
      setTimeout(() => {
        initWebSocket()
      }, 500)
    }

    function clearMessages() {
      if (confirm('确定要清除所有历史消息吗？')) {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'clear' }))
        } else {
          fetch('/api/messages', { method: 'DELETE' })
        }
      }
    }

    onMounted(() => {
      initWebSocket()
    })

    onUnmounted(() => {
      if (ws) {
        ws.close()
      }
      if (autoReconnectTimer) {
        clearTimeout(autoReconnectTimer)
      }
    })

    return {
      messages,
      reversedMessages,
      statusText,
      statusClass,
      isConnected,
      disconnect,
      reconnect,
      clearMessages
    }
  }
}

const ParsedData = {
  template: `
    <div>
      <div class="top-bar">
        <div>
          <h2>解析数据展示</h2>
          <span :class="['status-badge', statusClass]">{{ statusText }}</span>
        </div>
        <div class="btn-group">
          <button 
            v-if="isConnected" 
            class="btn btn-warning" 
            @click="disconnect"
          >
            🔌 断开连接
          </button>
          <button 
            v-else 
            class="btn btn-success" 
            @click="reconnect"
          >
            🔗 恢复连接
          </button>
          <button class="btn btn-danger" @click="clearMessages">
            🗑️ 一键清除历史消息
          </button>
        </div>
      </div>
      
      <div class="filter-section">
        <div class="filter-group">
          <label for="filterId">试验箱号码 (ID)</label>
          <input type="text" id="filterId" v-model="filterId" placeholder="输入试验箱号码">
        </div>
        <div class="filter-group">
          <label for="filterName">姓名</label>
          <input type="text" id="filterName" v-model="filterName" placeholder="输入姓名">
        </div>
      </div>
      
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>序号</th>
              <th>试验箱号码 (ID)</th>
              <th>姓名</th>
              <th>时间</th>
              <th>温度 (℃)</th>
              <th>湿度 (%)</th>
              <th>接收时间</th>
              <th>源文件</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="filteredData.length === 0">
              <td colspan="8" class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
                <p>{{ (filterId || filterName) ? '没有匹配的数据' : '暂无数据' }}</p>
              </td>
            </tr>
            <tr v-for="(item, index) in filteredData" :key="item.id">
              <td>{{ filteredData.length - index }}</td>
              <td><strong>{{ item.parsed.id || '-' }}</strong></td>
              <td>{{ item.parsed.name || '-' }}</td>
              <td>{{ item.parsed.time || '-' }}</td>
              <td :class="getTempClass(item.parsed.temp)">{{ item.parsed.temp || '-' }} ℃</td>
              <td>{{ item.parsed.humi || '-' }} %</td>
              <td>{{ item.timestamp }}</td>
              <td>checkin_temp_app.c</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  setup() {
    const messages = ref([])
    const filterId = ref('')
    const filterName = ref('')
    const statusText = ref('连接中...')
    const statusClass = ref('status-disconnected')
    const isConnected = ref(false)
    let ws = null

    const parsedData = computed(() => {
      return messages.value.map(msg => {
        try {
          return {
            ...msg,
            parsed: JSON.parse(msg.payload)
          }
        } catch {
          return {
            ...msg,
            parsed: null
          }
        }
      }).filter(item => item.parsed !== null)
    })

    const filteredData = computed(() => {
      const idFilter = filterId.value.trim().toLowerCase()
      const nameFilter = filterName.value.trim().toLowerCase()
      
      return parsedData.value.filter(item => {
        const idMatch = !idFilter || (item.parsed.id && item.parsed.id.toLowerCase().includes(idFilter))
        const nameMatch = !nameFilter || (item.parsed.name && item.parsed.name.toLowerCase().includes(nameFilter))
        return idMatch && nameMatch
      }).reverse()
    })

    function getTempClass(temp) {
      const tempValue = parseFloat(temp)
      return tempValue > 30 ? 'temp-high' : 'temp-normal'
    }

    function initWebSocket() {
      ws = new WebSocket(`ws://${window.location.host}`)
      
      ws.onopen = () => {
        statusText.value = '已连接'
        statusClass.value = 'status-connected'
        isConnected.value = true
      }
      
      ws.onmessage = (event) => {
        const data = JSON.parse(event.data)
        if (data.type === 'history') {
          messages.value = data.data
        } else if (data.type === 'new') {
          messages.value.push(data.data)
        } else if (data.type === 'cleared') {
          messages.value = []
        }
      }
      
      ws.onclose = () => {
        statusText.value = '已断开'
        statusClass.value = 'status-disconnected'
        isConnected.value = false
      }
      
      ws.onerror = () => {
        statusText.value = '连接错误'
        statusClass.value = 'status-disconnected'
        isConnected.value = false
      }
    }

    function disconnect() {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close(1000, '手动断开')
      }
      isConnected.value = false
      statusText.value = '已断开'
      statusClass.value = 'status-disconnected'
    }

    function reconnect() {
      if (ws) {
        ws.close()
      }
      statusText.value = '连接中...'
      statusClass.value = 'status-disconnected'
      isConnected.value = false
      setTimeout(() => {
        initWebSocket()
      }, 500)
    }

    function clearMessages() {
      if (confirm('确定要清除所有历史消息吗？')) {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'clear' }))
        } else {
          fetch('/api/messages', { method: 'DELETE' })
        }
      }
    }

    onMounted(() => {
      initWebSocket()
    })

    onUnmounted(() => {
      if (ws) {
        ws.close()
      }
    })

    return {
      messages,
      filterId,
      filterName,
      parsedData,
      filteredData,
      statusText,
      statusClass,
      isConnected,
      getTempClass,
      disconnect,
      reconnect,
      clearMessages
    }
  }
}

const routes = [
  { path: '/', name: 'RawMessages', component: RawMessages },
  { path: '/parsed', name: 'ParsedData', component: ParsedData }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

const App = {
  template: `
    <div class="container">
      <header>
        <h1>试验箱签到系统</h1>
        <nav>
          <router-link to="/" :class="{ active: $route.name === 'RawMessages' }">原始消息</router-link>
          <router-link to="/parsed" :class="{ active: $route.name === 'ParsedData' }">解析数据</router-link>
        </nav>
      </header>
      <main class="main-content">
        <router-view />
      </main>
    </div>
  `
}

const app = createApp(App)
app.use(router)
app.mount('#app')
