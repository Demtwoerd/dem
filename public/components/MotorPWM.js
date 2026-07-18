(function() {
  const MotorPWM = {
    template: `
      <div class="device-detail-page">
        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>电机驱动模块 数据详情</h2>
              <p>实时显示电机运行状态与PWM驱动占空比，支持远程调节转速</p>
            </div>
            <div class="header-actions">
              <button
                @click="refreshData"
                class="btn btn-primary"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <path d="M12 7v5l3 3" stroke-linecap="round" stroke-linejoin="round"></path>
                </svg>
                刷新数据
              </button>
              <button
                @click="clearMessages"
                class="btn btn-warning"
              >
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
              <label>目标占空比 (%)</label>
              <input
                v-model.number="targetDuty"
                type="number"
                min="0"
                max="100"
                placeholder="0-100"
                class="filter-input"
              />
            </div>
            <div class="form-actions">
              <button class="btn btn-primary" @click="sendCommand">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <polygon points="10,8 16,12 10,16" fill="currentColor" stroke="none"></polygon>
                </svg>
                发送指令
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
                <linearGradient id="motorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#E8C4C4"></stop>
                  <stop offset="100%" stop-color="#F7B8A8"></stop>
                </linearGradient>
              </defs>
              <circle cx="32" cy="32" r="28" stroke="url(#motorGrad)" stroke-width="2.5" fill="url(#motorGrad)" fill-opacity="0.1"></circle>
              <circle cx="32" cy="32" r="14" fill="url(#motorGrad)" fill-opacity="0.25" stroke="url(#motorGrad)" stroke-width="2.5"></circle>
              <circle cx="32" cy="32" r="4" fill="url(#motorGrad)"></circle>
              <path d="M32 6v8M32 50v8M6 32h8M50 32h8M13 13l6 6M45 45l-6-6M13 51l6-6M45 19l-6 6" stroke="url(#motorGrad)" stroke-width="2.5"></path>
            </svg>
            <p>暂无数据</p>
            <p class="empty-hint">等待电机驱动模块数据推送...</p>
          </div>

          <table v-else class="data-table">
            <thead>
              <tr>
                <th>电机状态</th>
                <th>PWM占空比</th>
                <th>目标占空比</th>
                <th>时间</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in displayMessages" :key="item._key">
                <td>
                  <span :class="['status-tag', item.running ? 'connected' : 'disconnected']">
                    {{ item.runningText }}
                  </span>
                </td>
                <td>{{ item.duty }}</td>
                <td>{{ item.targetDuty }}</td>
                <td>{{ item.time }}</td>
              </tr>
            </tbody>
          </table>

          <div v-if="messages.length > 0" class="pagination">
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
      const currentPage = Vue.ref(1)
      const pageSize = Vue.ref(10)
      const targetDuty = Vue.ref(50)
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
              running: parsed.running === true || parsed.running === 'true',
              runningText: parsed.running === true || parsed.running === 'true' ? '运行' : '停止',
              duty: (parsed.duty !== undefined ? parsed.duty : '--') + ' %',
              targetDuty: (parsed.targetDuty !== undefined ? parsed.targetDuty : '--') + ' %',
              time: parsed.time || msg.timestamp,
              _key: msg.id
            }
          } catch (e) {
            return {
              running: false,
              runningText: '停止',
              duty: '-- %',
              targetDuty: '-- %',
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
                return p && (p.module === 'motor' || p.duty !== undefined || p.running !== undefined)
              } catch (e) {
                return false
              }
            })
          } else if (data.type === 'new') {
            try {
              const p = JSON.parse(data.data.payload)
              if (p && (p.module === 'motor' || p.duty !== undefined || p.running !== undefined)) {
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
          ws.send(JSON.stringify({ type: 'refresh', module: 'motor' }))
        }
      }

      async function sendCommand() {
        if (ws && ws.readyState === WebSocket.OPEN) {
          const duty = Number(targetDuty.value)
          if (duty >= 0 && duty <= 100) {
            await window.sendSecuredMessage(ws, {
              type: 'command',
              module: 'motor',
              targetDuty: duty,
              running: duty > 0
            })
          }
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
        targetDuty,
        clearMessages,
        refreshData,
        sendCommand
      }
    }
  }

  window.MotorPWM = MotorPWM
})()
