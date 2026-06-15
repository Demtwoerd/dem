(function() {
  const GasSensorMQ2 = {
    template: `
      <div class="device-detail-page">
        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>气体传感器 数据详情</h2>
              <p>通过ADC采集MQ-2传感器数据，监测环境可燃气体浓度</p>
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

        <div class="table-card">
          <div v-if="messages.length === 0" class="empty-state">
            <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="gasGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#B1B5E0"></stop>
                  <stop offset="100%" stop-color="#F7B8A8"></stop>
                </linearGradient>
              </defs>
              <circle cx="32" cy="32" r="28" stroke="url(#gasGrad)" stroke-width="2.5" fill="url(#gasGrad)" fill-opacity="0.1"></circle>
              <circle cx="32" cy="36" r="12" fill="url(#gasGrad)" fill-opacity="0.25" stroke="url(#gasGrad)" stroke-width="2.5"></circle>
              <rect x="22" y="12" width="20" height="14" rx="3" fill="url(#gasGrad)" fill-opacity="0.2" stroke="url(#gasGrad)" stroke-width="2"></rect>
              <path d="M25 36l4-4 5 5 7-7" stroke="url(#gasGrad)" stroke-width="2.5" fill="none" stroke-linecap="round"></path>
            </svg>
            <p>暂无数据</p>
            <p class="empty-hint">等待 MQ-2 气体传感器数据推送...</p>
          </div>

          <table v-else class="data-table">
            <thead>
              <tr>
                <th>ADC采样值</th>
                <th>气体状态</th>
                <th>时间</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in displayMessages" :key="item._key">
                <td>{{ item.adc }}</td>
                <td>
                  <span :class="['status-tag', item.statusText === '正常' ? 'connected' : 'disconnected']">
                    {{ item.statusText }}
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
              adc: parsed.adc !== undefined ? parsed.adc : '--',
              statusText: parsed.status || '正常',
              time: parsed.time || msg.timestamp,
              _key: msg.id
            }
          } catch (e) {
            return {
              adc: '--',
              statusText: '异常',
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
                return p && (p.module === 'gas' || p.module === 'mq2' || p.adc !== undefined)
              } catch (e) {
                return false
              }
            })
          } else if (data.type === 'new') {
            try {
              const p = JSON.parse(data.data.payload)
              if (p && (p.module === 'gas' || p.module === 'mq2' || p.adc !== undefined)) {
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
          ws.send(JSON.stringify({ type: 'refresh', module: 'gas' }))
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
        clearMessages,
        refreshData
      }
    }
  }

  window.GasSensorMQ2 = GasSensorMQ2
})()
