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
                  <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"></path>
                </svg>
                {{ isConnected ? '断开连接' : '连接' }}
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
        
        <div class="filter-card">
          <div class="filter-form">
            <div class="form-item">
              <label>试验箱号码</label>
              <input 
                v-model="idFilter" 
                placeholder="请输入试验箱号码"
                class="filter-input"
              />
            </div>
            <div class="form-item">
              <label>姓名</label>
              <input 
                v-model="nameFilter" 
                placeholder="请输入姓名"
                class="filter-input"
              />
            </div>
            <div class="form-actions">
              <button class="btn btn-default" @click="resetFilter">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <polyline points="23 4 23 10 17 10"></polyline>
                  <path d="M4 20v-6h6"></path>
                  <path d="M20 20c0-4.4-4-8-9-8-1.1 0-2.1.2-3 .5"></path>
                  <line x1="12" y1="12" x2="12" y2="20"></line>
                </svg>
                重置
              </button>
              <button v-if="isPaused" class="btn btn-success" @click="resumeUpdates">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <polygon points="5 3 19 12 5 21 5 3"></polygon>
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
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <line x1="18" y1="20" x2="18" y2="10"></line>
              <line x1="12" y1="20" x2="12" y2="4"></line>
              <line x1="6" y1="20" x2="6" y2="14"></line>
            </svg>
            <p>暂无数据</p>
          </div>
          
          <table v-else class="data-table">
            <thead>
              <tr>
                <th>试验箱号码</th>
                <th>姓名</th>
                <th>时间</th>
                <th>文件</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, index) in displayMessages" :key="index">
                <td>{{ item.id }}</td>
                <td>{{ item.name }}</td>
                <td>{{ item.time }}</td>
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
      const idFilter = Vue.ref('')
      const nameFilter = Vue.ref('')
      const currentPage = Vue.ref(1)
      const pageSize = Vue.ref(10)
      let ws = null

      const filteredMessages = Vue.computed(() => {
        if (!idFilter.value && !nameFilter.value) {
          return messages.value
        }
        return messages.value.filter(msg => {
          try {
            const parsed = JSON.parse(msg.payload)
            const idMatch = !idFilter.value || String(parsed.id).toLowerCase().includes(idFilter.value.toLowerCase())
            const nameMatch = !nameFilter.value || String(parsed.name).toLowerCase().includes(nameFilter.value.toLowerCase())
            return idMatch && nameMatch
          } catch (e) {
            return false
          }
        })
      })

      const totalPages = Vue.computed(() => {
        return Math.ceil(filteredMessages.value.length / pageSize.value) || 1
      })

      const displayMessages = Vue.computed(() => {
        const start = (currentPage.value - 1) * pageSize.value
        const end = start + pageSize.value
        return filteredMessages.value.slice(start, end).map(msg => {
          const parsed = JSON.parse(msg.payload)
          return {
            id: parsed.id || '',
            name: parsed.name || '',
            time: parsed.time || msg.timestamp,
            file: parsed.file || ''
          }
        })
      })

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
            messages.value = data.data
          } else if (data.type === 'new') {
            if (!isPaused.value) {
              messages.value.unshift(data.data)
            }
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

      function clearMessages() {
        fetch('/api/messages', { method: 'DELETE' })
          .then(() => {
            messages.value = []
            currentPage.value = 1
          })
      }

      function applyFilter() {
        currentPage.value = 1
      }

      function resetFilter() {
        idFilter.value = ''
        nameFilter.value = ''
        currentPage.value = 1
        isPaused.value = true
      }

      function resumeUpdates() {
        isPaused.value = false
      }

      Vue.onMounted(() => {
        initWebSocket()
      })

      Vue.onUnmounted(() => {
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
        idFilter,
        nameFilter,
        currentPage,
        pageSize,
        toggleConnection,
        clearMessages,
        applyFilter,
        resetFilter,
        resumeUpdates
      }
    }
  }
  
  window.ParsedData = ParsedData
})()
