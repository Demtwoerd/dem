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
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <path d="M12 6v6l4 2" stroke-linecap="round" stroke-linejoin="round"></path>
                </svg>
                {{ isConnected ? '断开连接' : '开始接收' }}
              </button>
              <button 
                @click="clearMessages"
                class="btn btn-warning"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <path d="M8 12h8" stroke-linecap="round"></path>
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
          <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="32" cy="32" r="28" stroke="url(#iconGrad1)" stroke-width="2.5" fill="url(#iconGrad2)" fill-opacity="0.1"></circle>
            <defs>
              <linearGradient id="iconGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#B1B5E0"></stop>
                <stop offset="100%" stop-color="#F7B8A8"></stop>
              </linearGradient>
              <linearGradient id="iconGrad2" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#B1B5E0"></stop>
                <stop offset="100%" stop-color="#F7B8A8"></stop>
              </linearGradient>
            </defs>
            <path d="M20 28c0-3 2-5 5-5h14c3 0 5 2 5 5v6c0 3-2 5-5 5H30l-6 5v-5h-4c-3 0-5-2-5-5v-6z" fill="url(#iconGrad1)" fill-opacity="0.15" stroke="url(#iconGrad1)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></path>
            <circle cx="26" cy="31" r="2.5" fill="url(#iconGrad1)"></circle>
            <circle cx="32" cy="31" r="2.5" fill="url(#iconGrad1)"></circle>
            <circle cx="38" cy="31" r="2.5" fill="url(#iconGrad1)"></circle>
          </svg>
          <p>暂无消息</p>
          <button class="btn btn-primary" @click="forceConnect">开始接收</button>
        </div>
        
        <div v-else class="message-timeline">
          <div 
            v-for="(msg, index) in messages" 
            :key="msg.id"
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
        
        ws = new WebSocket('ws://' + window.location.host)
        
        ws.onopen = () => {
          isConnected.value = true
        }
        
        ws.onmessage = (event) => {
          const data = JSON.parse(event.data)
          if (data.type === 'history') {
            messages.value = data.data.map(function(m, i) {
              return { time: m.timestamp, content: m.payload, id: i }
            })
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
          localStorage.setItem('mqttManualDisconnect', 'true')
        } else {
          localStorage.setItem('mqttManualDisconnect', 'false')
          initWebSocket()
        }
      }

      function forceConnect() {
        localStorage.setItem('mqttManualDisconnect', 'false')
        if (ws) {
          ws.close()
        }
        ws = new WebSocket('ws://' + window.location.host)
        ws.onopen = () => {
          isConnected.value = true
        }
        ws.onmessage = (event) => {
          const data = JSON.parse(event.data)
          if (data.type === 'history') {
            messages.value = data.data.map(function(m, i) {
              return { time: m.timestamp, content: m.payload, id: i }
            })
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
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'clear' }))
        } else {
          fetch('/api/messages', { method: 'DELETE' })
          messages.value = []
        }
      }

      Vue.onMounted(function() {
        const wasManuallyDisconnected = localStorage.getItem('mqttManualDisconnect') === 'true'
        if (!wasManuallyDisconnected) {
          initWebSocket()
        }
      })

      Vue.onUnmounted(function() {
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
