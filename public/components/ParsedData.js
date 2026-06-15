(function() {
  const ParsedData = {
    template: `
      <div class="parsed-data-page">
        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>解析数据</h2>
              <p>对收到的 MQTT 消息进行解析，展示试验箱号码、姓名等信息</p>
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
        
        <div class="filter-card">
          <div class="filter-form">
            <div class="form-item">
              <label>设备</label>
              <input 
                v-model="deviceFilter" 
                placeholder="请输入设备名称"
                class="filter-input"
              />
            </div>
            <div class="form-item">
              <label>时间</label>
              <input 
                v-model="timeFilter" 
                placeholder="请输入时间 (如: 10:30)"
                class="filter-input"
              />
            </div>
            <div class="form-actions">
              <button class="btn btn-default" @click="resetFilter">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <path d="M12 7v5l3 3" stroke-linecap="round" stroke-linejoin="round"></path>
                </svg>
                重置
              </button>
              <button v-if="isPaused" class="btn btn-success" @click="resumeUpdates">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <polygon points="10 9 10 15 16 12 10 9" fill="currentColor" stroke-linejoin="round"></polygon>
                </svg>
                恢复更新
              </button>
            </div>
          </div>
        </div>
        
        <div class="status-card">
          <div class="status-row">
            <span :class="['status-tag', isConnected ? 'connected' : 'disconnected']">
              {{ isConnected ? '已连接' : '未连接' }}
            </span>
            <span class="status-text">共 {{ filteredMessages.length }} 条记录</span>
          </div>
        </div>
        
        <div class="table-card">
          <div v-if="filteredMessages.length === 0" class="empty-state">
            <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="32" cy="32" r="28" stroke="url(#iconGrad3)" stroke-width="2.5" fill="url(#iconGrad4)" fill-opacity="0.1"></circle>
              <defs>
                <linearGradient id="iconGrad3" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#B1B5E0"></stop>
                  <stop offset="100%" stop-color="#F7B8A8"></stop>
                </linearGradient>
                <linearGradient id="iconGrad4" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#B1B5E0"></stop>
                  <stop offset="100%" stop-color="#F7B8A8"></stop>
                </linearGradient>
              </defs>
              <rect x="18" y="22" width="28" height="20" rx="3" fill="url(#iconGrad3)" fill-opacity="0.15" stroke="url(#iconGrad3)" stroke-width="2.5"></rect>
              <line x1="24" y1="30" x2="40" y2="30" stroke="url(#iconGrad3)" stroke-width="2" stroke-linecap="round"></line>
              <line x1="24" y1="35" x2="40" y2="35" stroke="url(#iconGrad3)" stroke-width="2" stroke-linecap="round"></line>
              <line x1="24" y1="40" x2="34" y2="40" stroke="url(#iconGrad3)" stroke-width="2" stroke-linecap="round"></line>
            </svg>
            <p>暂无数据</p>
            <p class="empty-hint">等待 MQTT 消息推送...</p>
          </div>
          
          <table v-else class="data-table">
            <thead>
              <tr>
                <th>设备</th>
                <th>时间</th>
                <th>数据内容</th>
                <th>备注/文件</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in displayMessages" :key="item._key">
                <td>{{ item.device }}</td>
                <td>{{ item.time }}</td>
                <td>{{ item.content }}</td>
                <td>
                  <span v-if="item.file" class="file-tag">{{ item.file }}</span>
                  <span v-else class="empty-text">-</span>
                </td>
              </tr>
            </tbody>
          </table>
          
          <div v-if="filteredMessages.length > 0" class="pagination">
            <button 
              class="pagination-btn" 
              :disabled="currentPage === 1"
              @click="currentPage--"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
            <span class="pagination-info">{{ currentPage }} / {{ totalPages }}</span>
            <button 
              class="pagination-btn" 
              :disabled="currentPage === totalPages"
              @click="currentPage++"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </button>
          </div>
        </div>
      </div>
    `,
    setup() {
      const messages = Vue.ref([])
      const isConnected = Vue.ref(false)
      const isPaused = Vue.ref(false)
      const deviceFilter = Vue.ref('')
      const timeFilter = Vue.ref('')
      const currentPage = Vue.ref(1)
      const pageSize = Vue.ref(10)
      let ws = null

      function safeParsePayload(msg) {
        try {
          if (!msg || !msg.payload) {
            return null
          }
          const parsed = JSON.parse(msg.payload)
          return parsed
        } catch (e) {
          return null
        }
      }

      const filteredMessages = Vue.computed(function() {
        const rawList = messages.value || []
        if (!deviceFilter.value && !timeFilter.value) {
          return rawList
        }
        return rawList.filter(function(msg) {
          const parsed = safeParsePayload(msg)
          if (!parsed) {
            return false
          }
          const deviceMatch = !deviceFilter.value || String(parsed.device || parsed.module || '').toLowerCase().includes(deviceFilter.value.toLowerCase())
          const timeMatch = !timeFilter.value || String(parsed.time || msg.timestamp || '').toLowerCase().includes(timeFilter.value.toLowerCase())
          return deviceMatch && timeMatch
        })
      })

      const totalPages = Vue.computed(function() {
        return Math.ceil(filteredMessages.value.length / pageSize.value) || 1
      })

      const displayMessages = Vue.computed(function() {
        const start = (currentPage.value - 1) * pageSize.value
        const end = start + pageSize.value
        const slice = filteredMessages.value.slice(start, end)
        return slice.map(function(msg) {
          const parsed = safeParsePayload(msg)
          if (parsed) {
            return {
              device: parsed.device || parsed.module || '',
              time: parsed.time || msg.timestamp,
              content: parsed.content || (function() {
                const parts = []
                if (parsed.temperature !== undefined) parts.push('温度: ' + parsed.temperature + '℃')
                if (parsed.humidity !== undefined) parts.push('湿度: ' + parsed.humidity + '%')
                if (parsed.lux !== undefined) parts.push('光照: ' + parsed.lux + 'lux')
                if (parsed.duty !== undefined) parts.push('占空比: ' + parsed.duty + '%')
                if (parsed.adc !== undefined) parts.push('ADC: ' + parsed.adc)
                if (parsed.hasHuman !== undefined) parts.push('人体: ' + (parsed.hasHuman ? '有' : '无'))
                if (parsed.page !== undefined) parts.push('页面: ' + parsed.page)
                return parts.length > 0 ? parts.join(' | ') : JSON.stringify(parsed).substring(0, 50)
              })(),
              file: parsed.file || parsed.status || '',
              _key: msg.id
            }
          }
          return {
            device: '(非JSON)',
            time: msg.timestamp,
            content: '-',
            file: msg.payload,
            _key: msg.id
          }
        })
      })

      function initWebSocket() {
        if (ws) {
          ws.close()
        }

        ws = new WebSocket('ws://' + window.location.host)

        ws.onopen = function() {
          isConnected.value = true
        }

        ws.onmessage = function(event) {
          const data = JSON.parse(event.data)
          if (data.type === 'history') {
            messages.value = data.data
          } else if (data.type === 'new') {
            if (!isPaused.value) {
              messages.value.unshift(data.data)
            }
          } else if (data.type === 'cleared') {
            messages.value = []
          }
        }

        ws.onclose = function() {
          isConnected.value = false
        }

        ws.onerror = function() {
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

      function clearMessages() {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'clear' }))
          currentPage.value = 1
        } else {
          fetch('/api/messages', { method: 'DELETE' })
          messages.value = []
          currentPage.value = 1
        }
      }

      function resetFilter() {
        deviceFilter.value = ''
        timeFilter.value = ''
        currentPage.value = 1
      }

      function resumeUpdates() {
        isPaused.value = false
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
        filteredMessages,
        displayMessages,
        totalPages,
        isConnected,
        isPaused,
        deviceFilter,
        timeFilter,
        currentPage,
        pageSize,
        toggleConnection,
        clearMessages,
        resetFilter,
        resumeUpdates
      }
    }
  }

  window.ParsedData = ParsedData
})()
