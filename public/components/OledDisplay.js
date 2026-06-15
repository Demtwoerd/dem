(function() {
  const OledDisplay = {
    template: `
      <div class="device-detail-page">
        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>OLED显示屏 控制详情</h2>
              <p>控制OLED显示屏的页面切换与内容显示，支持远程更新显示数据</p>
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

        <div class="filter-card">
          <div class="filter-form">
            <div class="form-item">
              <label>显示页面</label>
              <select v-model="targetPage" class="filter-input">
                <option value="主菜单">主菜单</option>
                <option value="温湿度">温湿度</option>
                <option value="光照">光照</option>
                <option value="气体">气体</option>
                <option value="人体红外">人体红外</option>
              </select>
            </div>
            <div class="form-actions">
              <button class="btn btn-primary" @click="switchPage">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <rect x="4" y="4" width="16" height="16" rx="2"></rect>
                  <path d="M9 12l2 2 4-4" stroke-linecap="round" stroke-linejoin="round"></path>
                </svg>
                切换页面
              </button>
              <button class="btn btn-success" @click="turnOnScreen">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <rect x="4" y="4" width="16" height="16" rx="2" fill="currentColor" fill-opacity="0.2"></rect>
                </svg>
                点亮屏幕
              </button>
              <button class="btn btn-danger" @click="turnOffScreen">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <rect x="4" y="4" width="16" height="16" rx="2"></rect>
                  <path d="M9 9l6 6M15 9l-6 6" stroke-linecap="round"></path>
                </svg>
                熄灭屏幕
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

        <div class="table-card">
          <div v-if="messages.length === 0" class="empty-state">
            <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="oledGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#B1B5E0"></stop>
                  <stop offset="100%" stop-color="#F7B8A8"></stop>
                </linearGradient>
              </defs>
              <circle cx="32" cy="32" r="28" stroke="url(#oledGrad)" stroke-width="2.5" fill="url(#oledGrad)" fill-opacity="0.1"></circle>
              <rect x="12" y="14" width="40" height="36" rx="4" fill="url(#oledGrad)" fill-opacity="0.2" stroke="url(#oledGrad)" stroke-width="2.5"></rect>
              <rect x="16" y="18" width="32" height="28" rx="2" fill="url(#oledGrad)" fill-opacity="0.5"></rect>
              <path d="M22 26h20M22 32h16M22 38h20" stroke="#fff" stroke-width="1.5" opacity="0.8"></path>
            </svg>
            <p>暂无数据</p>
            <p class="empty-hint">等待 OLED 显示屏状态数据推送...</p>
          </div>

          <table v-else class="data-table">
            <thead>
              <tr>
                <th>显示页面</th>
                <th>屏幕状态</th>
                <th>时间</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in displayMessages" :key="item._key">
                <td>{{ item.page }}</td>
                <td>
                  <span :class="['status-tag', item.screenOn ? 'connected' : 'disconnected']">
                    {{ item.screenText }}
                  </span>
                </td>
                <td>{{ item.time }}</td>
              </tr>
            </tbody>
          </table>

          <div v-if="messages.length > 0" class="pagination">
            <button class="pagination-btn" :disabled="currentPage === 1" @click="currentPage--">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
            <span class="pagination-info">{{ currentPage }} / {{ totalPages }}</span>
            <button class="pagination-btn" :disabled="currentPage === totalPages" @click="currentPage++">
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
      const currentPage = Vue.ref(1)
      const pageSize = Vue.ref(10)
      const targetPage = Vue.ref('主菜单')
      let ws = null

      const totalPages = Vue.computed(function() {
        return Math.ceil(messages.value.length / pageSize.value) || 1
      })

      const displayMessages = Vue.computed(function() {
        const start = (currentPage.value - 1) * pageSize.value
        const end = start + pageSize.value
        return messages.value.slice(start, end).map(function(msg) {
          try {
            const parsed = JSON.parse(msg.payload)
            return {
              page: parsed.page || '--',
              screenOn: parsed.screen === '点亮' || parsed.screen === true || parsed.screenOn === true,
              screenText: parsed.screen || (parsed.screenOn ? '点亮' : '熄灭'),
              time: parsed.time || msg.timestamp,
              _key: msg.id
            }
          } catch (e) {
            return {
              page: '--',
              screenOn: false,
              screenText: '熄灭',
              time: msg.timestamp,
              _key: msg.id
            }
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
            messages.value = (data.data || []).filter(function(m) {
              try {
                const p = JSON.parse(m.payload)
                return p && (p.module === 'oled' || p.page !== undefined || p.screen !== undefined)
              } catch (e) {
                return false
              }
            })
          } else if (data.type === 'new') {
            try {
              const p = JSON.parse(data.data.payload)
              if (p && (p.module === 'oled' || p.page !== undefined || p.screen !== undefined)) {
                messages.value.unshift(data.data)
              }
            } catch (e) {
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

      function clearMessages() {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'clear' }))
        } else {
          fetch('/api/messages', { method: 'DELETE' })
        }
        messages.value = []
        currentPage.value = 1
      }

      function refreshData() {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'refresh', module: 'oled' }))
        }
      }

      function switchPage() {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            type: 'command',
            module: 'oled',
            action: 'switchPage',
            page: targetPage.value
          }))
        }
      }

      function turnOnScreen() {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            type: 'command',
            module: 'oled',
            action: 'turnOn'
          }))
        }
      }

      function turnOffScreen() {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            type: 'command',
            module: 'oled',
            action: 'turnOff'
          }))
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
        currentPage,
        totalPages,
        displayMessages,
        targetPage,
        clearMessages,
        refreshData,
        switchPage,
        turnOnScreen,
        turnOffScreen
      }
    }
  }

  window.OledDisplay = OledDisplay
})()
