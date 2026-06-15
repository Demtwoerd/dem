(function() {
  const DeviceHub = {
    template: `
      <div class="device-hub-page">
        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>设备数据监控</h2>
              <p>实时查看各传感器与执行器模块的运行数据与状态</p>
            </div>
            <div class="header-actions">
              <button
                @click="refreshAll"
                class="btn btn-primary"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <path d="M12 7v5l3 3" stroke-linecap="round" stroke-linejoin="round"></path>
                  <path d="M8 5h3l-1 3" stroke-linecap="round" stroke-linejoin="round"></path>
                </svg>
                刷新全部数据
              </button>
              <button
                @click="clearAllData"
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

        <div class="status-card">
          <div class="status-row">
            <span :class="['status-tag', overallStatus === 'all-online' ? 'connected' : 'disconnected']">
              {{ overallStatusText }}
            </span>
            <span class="status-text">共 {{ totalRecords }} 条设备数据记录</span>
          </div>
        </div>

        <div class="device-grid">
          <div
            v-for="module in modules"
            :key="module.id"
            class="device-card"
            @click="$router.push(module.path)"
          >
            <div class="device-header">
              <div class="device-icon">
                <svg :viewBox="'0 0 ' + module.iconSize + ' ' + module.iconSize" fill="none" stroke="currentColor" stroke-width="2">
                  <defs>
                    <linearGradient :id="'devGrad-' + module.id" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#B1B5E0"></stop>
                      <stop offset="100%" stop-color="#F7B8A8"></stop>
                    </linearGradient>
                  </defs>
                  <circle :cx="module.iconSize/2" :cy="module.iconSize/2" :r="module.iconSize/2 - 4" :fill="'url(#devGrad-' + module.id + ')'" fill-opacity="0.15" :stroke="'url(#devGrad-' + module.id + ')'" stroke-width="2"></circle>
                  <g v-html="module.iconPath"></g>
                </svg>
              </div>
              <h3>{{ module.name }}</h3>
            </div>
            <div class="device-preview">
              <p class="preview-text">{{ module.preview }}</p>
            </div>
            <div class="device-footer">
              <span :class="['status-tag', module.online ? 'connected' : 'disconnected']">
                {{ module.online ? '运行正常' : '通信异常' }}
              </span>
              <button class="feature-btn">
                查看详情
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M9 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round"></path>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    `,
    setup() {
      const isConnected = Vue.ref(false)
      const lastMessages = Vue.ref({})
      let ws = null

      const modules = Vue.ref([
        {
          id: 'aht20',
          name: '温湿度传感器 AHT20',
          path: '/device/aht20',
          iconSize: 48,
          iconPath: '<path d="M20 32c0 5-4 9-8 9s-8-4-8-9V16h16v16z" fill="url(#devGrad-aht20)" fill-opacity="0.3" stroke="url(#devGrad-aht20)" stroke-width="2"></path><circle cx="24" cy="32" r="3" fill="url(#devGrad-aht20)"></circle><rect x="21" y="16" width="6" height="16" rx="1" fill="url(#devGrad-aht20)" fill-opacity="0.2"></rect>',
          preview: '温度: -- ℃  湿度: -- %RH',
          online: false
        },
        {
          id: 'motor',
          name: '电机驱动模块 PWM',
          path: '/device/motor',
          iconSize: 48,
          iconPath: '<circle cx="24" cy="24" r="10" fill="url(#devGrad-motor)" fill-opacity="0.3" stroke="url(#devGrad-motor)" stroke-width="2"></circle><circle cx="24" cy="24" r="3" fill="url(#devGrad-motor)"></circle><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l-4-4M11 37l4-4M33 15l-4 4" stroke="url(#devGrad-motor)" stroke-width="2"></path>',
          preview: '电机状态: --  占空比: --%',
          online: false
        },
        {
          id: 'light',
          name: '光照传感器 BH1750',
          path: '/device/light',
          iconSize: 48,
          iconPath: '<circle cx="24" cy="24" r="8" fill="url(#devGrad-light)" fill-opacity="0.4" stroke="url(#devGrad-light)" stroke-width="2"></circle><path d="M24 8v6M24 34v6M8 24h6M34 24h6M12 12l4 4M32 32l-4-4M12 36l4-4M32 16l-4 4" stroke="url(#devGrad-light)" stroke-width="2.5"></path>',
          preview: '光照强度: -- lux  环境: --',
          online: false
        },
        {
          id: 'gas',
          name: '气体传感器 MQ-2',
          path: '/device/gas',
          iconSize: 48,
          iconPath: '<circle cx="24" cy="28" r="10" fill="url(#devGrad-gas)" fill-opacity="0.3" stroke="url(#devGrad-gas)" stroke-width="2"></circle><path d="M18 28l3-3 4 4 5-5" stroke="url(#devGrad-gas)" stroke-width="2" fill="none"></path><rect x="18" y="8" width="12" height="10" rx="2" fill="url(#devGrad-gas)" fill-opacity="0.25" stroke="url(#devGrad-gas)" stroke-width="2"></rect>',
          preview: 'ADC采样值: --  浓度: --',
          online: false
        },
        {
          id: 'pir',
          name: '人体红外传感器 PIR',
          path: '/device/pir',
          iconSize: 48,
          iconPath: '<circle cx="24" cy="22" r="10" fill="url(#devGrad-pir)" fill-opacity="0.3" stroke="url(#devGrad-pir)" stroke-width="2"></circle><ellipse cx="24" cy="22" rx="4" ry="6" fill="url(#devGrad-pir)" fill-opacity="0.4"></ellipse><path d="M14 38h20M18 38v4M30 38v4" stroke="url(#devGrad-pir)" stroke-width="2"></path>',
          preview: '人体状态: --  触发次数: --次',
          online: false
        },
        {
          id: 'oled',
          name: 'OLED显示屏 SSD1306',
          path: '/device/oled',
          iconSize: 48,
          iconPath: '<rect x="8" y="10" width="32" height="28" rx="3" fill="url(#devGrad-oled)" fill-opacity="0.2" stroke="url(#devGrad-oled)" stroke-width="2"></rect><rect x="12" y="14" width="24" height="20" rx="1" fill="url(#devGrad-oled)" fill-opacity="0.4"></rect><path d="M16 20h16M16 24h12M16 28h14" stroke="#fff" stroke-width="1.5" opacity="0.6"></path>',
          preview: '显示页面: --  屏幕状态: --',
          online: false
        }
      ])

      const totalRecords = Vue.computed(function() {
        return modules.value.reduce(function(sum, m) {
          return sum + (lastMessages.value[m.id] ? 1 : 0)
        }, 0)
      })

      const onlineCount = Vue.computed(function() {
        return modules.value.filter(function(m) { return m.online }).length
      })

      const overallStatus = Vue.computed(function() {
        if (onlineCount.value === 0) return 'all-offline'
        if (onlineCount.value === modules.value.length) return 'all-online'
        return 'partial'
      })

      const overallStatusText = Vue.computed(function() {
        if (overallStatus.value === 'all-online') return '全部在线'
        if (overallStatus.value === 'all-offline') return '全部离线'
        return '部分设备离线'
      })

      function parseModuleData(msg, moduleId) {
        try {
          if (!msg || !msg.payload) return null
          const parsed = JSON.parse(msg.payload)
          if (!parsed) return null

          if (moduleId === 'aht20') {
            return '温度: ' + (parsed.temperature ? parsed.temperature.toFixed(1) : '--') + ' ℃  湿度: ' + (parsed.humidity ? parsed.humidity.toFixed(1) : '--') + ' %RH'
          }
          if (moduleId === 'motor') {
            return '电机状态: ' + (parsed.running ? '运行' : '停止') + '  占空比: ' + (parsed.duty || '--') + '%'
          }
          if (moduleId === 'light') {
            return '光照强度: ' + (parsed.lux || '--') + ' lux  环境: ' + (parsed.level || '--')
          }
          if (moduleId === 'gas') {
            return 'ADC采样值: ' + (parsed.adc || '--') + '  浓度: ' + (parsed.status || '--')
          }
          if (moduleId === 'pir') {
            return '人体状态: ' + (parsed.hasHuman ? '有人' : '无人') + '  触发次数: ' + (parsed.count || '0') + '次'
          }
          if (moduleId === 'oled') {
            return '显示页面: ' + (parsed.page || '--') + '  屏幕状态: ' + (parsed.screen || '--')
          }
        } catch (e) {
          return null
        }
        return null
      }

      function updateModulePreview(msg) {
        try {
          if (!msg || !msg.payload) return
          const parsed = JSON.parse(msg.payload)
          if (!parsed || !parsed.module) return

          const moduleId = parsed.module
          const module = modules.value.find(function(m) { return m.id === moduleId })
          if (module) {
            module.online = true
            lastMessages.value[moduleId] = msg
            const preview = parseModuleData(msg, moduleId)
            if (preview) module.preview = preview
          }
        } catch (e) {
        }
      }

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
            const arr = data.data || []
            for (var i = 0; i < arr.length; i++) {
              updateModulePreview(arr[i])
            }
          } else if (data.type === 'new') {
            updateModulePreview(data.data)
          } else if (data.type === 'cleared') {
            modules.value.forEach(function(m) {
              m.online = false
              m.preview = getDefaultPreview(m.id)
            })
            lastMessages.value = {}
          }
        }
        ws.onclose = function() {
          isConnected.value = false
        }
        ws.onerror = function() {
          isConnected.value = false
        }
      }

      function getDefaultPreview(moduleId) {
        const defaults = {
          aht20: '温度: -- ℃  湿度: -- %RH',
          motor: '电机状态: --  占空比: --%',
          light: '光照强度: -- lux  环境: --',
          gas: 'ADC采样值: --  浓度: --',
          pir: '人体状态: --  触发次数: --次',
          oled: '显示页面: --  屏幕状态: --'
        }
        return defaults[moduleId] || ''
      }

      function refreshAll() {
        modules.value.forEach(function(m) {
          m.online = false
          m.preview = getDefaultPreview(m.id)
        })
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'refresh' }))
        }
      }

      function clearAllData() {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'clear' }))
        } else {
          fetch('/api/messages', { method: 'DELETE' })
        }
        modules.value.forEach(function(m) {
          m.online = false
          m.preview = getDefaultPreview(m.id)
        })
        lastMessages.value = {}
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
        modules,
        totalRecords,
        overallStatus,
        overallStatusText,
        isConnected,
        refreshAll,
        clearAllData,
        toggleConnection
      }
    }
  }

  window.DeviceHub = DeviceHub
})()
