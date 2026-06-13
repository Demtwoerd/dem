(function() {
  const RawMessages = {
    template: `
      <div class="raw-messages-page">
        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>原始消息</h2>
              <p>实时接收并展示 MQTT 原始消息数据</p>
            </div>
            <div class="header-actions">
              <button 
                @click="toggleConnection"
                :class="['btn', isConnected ? 'btn-danger' : 'btn-success']"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"></path>
                </svg>
                {{ isConnected ? '断开连接' : '开始接收' }}
              </button>
              <button 
                @click="clearMessages"
                class="btn btn-warning"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
                清除历史消息
              </button>
            </div>
          </div>
        </div>
        
        <div class="status-card">
          <div class="status-row">
            <span :class="['status-tag', isConnected ? 'connected' : 'disconnected']">
              {{ isConnected ? '已连接' : '未连接' }}
            </span>
            <span class="status-text">共 {{ messages.length }} 条消息</span>
          </div>
        </div>
        
        <div v-if="messages.length === 0" class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
          <p>暂无消息</p>
          <button class="btn btn-primary" @click="forceConnect">开始接收</button>
        </div>
        
        <div v-else class="message-timeline">
          <div 
            v-for="(msg, index) in messages" 
            :key="index"
            class="timeline-item"
          >
            <div class="timeline-dot"></div>
            <div class="timeline-content">
              <div class="timeline-time">{{ msg.time }}</div>
              <div class="message-card">
                <div class="message-meta">
                  <span class="meta-item">序号: {{ index + 1 }}</span>
                  <span class="meta-item">时间: {{ msg.time }}</span>
                </div>
                <pre class="message-content">{{ msg.content }}</pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    `,
    setup() {
      const messages = Vue.ref([])
      const isConnected = Vue.ref(false)
      let ws = null

      function initWebSocket() {
        if (ws) {
          ws.close()
        }
        
        ws = new WebSocket(`ws://${window.location.host}`)
        
        ws.onopen = () => {
          isConnected.value = true
        }
        
        ws.onmessage = (event) => {
          const data = JSON.parse(event.data)
          if (data.type === 'history') {
            messages.value = data.data.map((m, i) => ({
              time: m.timestamp,
              content: m.payload,
              id: i
            }))
          } else if (data.type === 'new') {
            messages.value.unshift({
              time: data.data.timestamp,
              content: data.data.payload,
              id: Date.now()
            })
          } else if (data.type === 'cleared') {
            messages.value = []
          }
        }
        
        ws.onclose = () => {
          isConnected.value = false
        }
        
        ws.onerror = () => {
          isConnected.value = false
        }
      }

      function toggleConnection() {
        if (isConnected.value) {
          if (ws) {
            ws.close()
          }
        } else {
          initWebSocket()
        }
      }

      function forceConnect() {
        if (ws) {
          ws.close()
        }
        ws = new WebSocket(`ws://${window.location.host}`)
        ws.onopen = () => {
          isConnected.value = true
        }
        ws.onmessage = (event) => {
          const data = JSON.parse(event.data)
          if (data.type === 'history') {
            messages.value = data.data.map((m, i) => ({
              time: m.timestamp,
              content: m.payload,
              id: i
            }))
          } else if (data.type === 'new') {
            messages.value.unshift({
              time: data.data.timestamp,
              content: data.data.payload,
              id: Date.now()
            })
          } else if (data.type === 'cleared') {
            messages.value = []
          }
        }
        ws.onclose = () => {
          isConnected.value = false
        }
        ws.onerror = () => {
          isConnected.value = false
        }
      }

      function clearMessages() {
        fetch('/api/messages', { method: 'DELETE' })
          .then(() => {
            messages.value = []
          })
      }

      Vue.onMounted(() => {
      })

      Vue.onUnmounted(() => {
        if (ws) {
          ws.close()
        }
      })

      return {
        messages,
        isConnected,
        toggleConnection,
        forceConnect,
        clearMessages
      }
    }
  }
  
  window.RawMessages = RawMessages
})()
