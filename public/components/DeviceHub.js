(function() {
  const DeviceHub = {
    template: `
      <div class="device-hub-page">
        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>设备控制</h2>
              <p>家居设备总控中心，管理所有传感器与执行器模块</p>
            </div>
            <div class="header-actions">
              <button
                @click="refreshAll"
                class="btn btn-primary"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <path d="M12 7v5l3 3" stroke-linecap="round" stroke-linejoin="round"></path>
                </svg>
                刷新全部数据
              </button>
              <button
                @click="clearAll"
                class="btn btn-warning"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <path d="M8 12h8" stroke-linecap="round"></path>
                </svg>
                清空全部数据
              </button>
            </div>
          </div>
        </div>

        <div class="status-card">
          <div class="status-row">
            <span :class="['status-tag', isConnected ? 'connected' : 'disconnected']">
              {{ isConnected ? '系统在线' : '部分设备离线' }}
            </span>
            <span class="status-text">共 {{ modules.length }} 个功能模块</span>
          </div>
        </div>

        <div class="device-grid">
          <div
            v-for="module in modules"
            :key="module.id"
            :class="['device-card', module.isAnimation && 'device-card-animation']"
            @click="goToModule(module.path)"
          >
            <div class="device-header">
              <div class="device-icon">
                <svg v-html="module.icon" viewBox="0 0 48 48" fill="none"></svg>
              </div>
              <h3>{{ module.name }}</h3>
            </div>

            <div class="device-preview">
              <p class="preview-text">{{ module.description }}</p>
            </div>

            <div class="device-footer">
              <span :class="['status-tag', module.online ? 'connected' : 'disconnected']">
                {{ module.online ? '在线' : '离线' }}
              </span>
              <button
                class="btn btn-primary"
                @click.stop="goToModule(module.path)"
              >
                进入模块
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    `,
    setup() {
      const isConnected = Vue.ref(false)
      const router = VueRouter.useRouter()
      let ws = null

      // 统一图标渐变: B1B5E0 -> C4C4E8 (冷紫 -> 淡紫)
      const gradientDef = (id) => `<defs><linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#B1B5E0"></stop><stop offset="100%" stop-color="#C4C4E8"></stop></linearGradient></defs>`

      const modules = Vue.ref([
        {
          id: 'temp-humidity',
          name: '温湿度传感器',
          description: 'AHT20 环境温湿度实时监测',
          path: '/device/temp-humidity',
          online: false,
          icon: gradientDef('hub-temp') +
            `<circle cx="24" cy="24" r="20" fill="url(#hub-temp)" fill-opacity="0.15" stroke="url(#hub-temp)" stroke-width="2"></circle>` +
            `<path d="M24 14v20" stroke="url(#hub-temp)" stroke-width="2.2" stroke-linecap="round"></path>` +
            `<circle cx="24" cy="38" r="5" fill="url(#hub-temp)" fill-opacity="0.3" stroke="url(#hub-temp)" stroke-width="2"></circle>` +
            `<circle cx="24" cy="38" r="2" fill="url(#hub-temp)" fill-opacity="0.55"></circle>`
        },
        {
          id: 'gas',
          name: '可燃气体检测',
          description: 'MQ-2 可燃气体浓度与报警监测',
          path: '/device/gas',
          online: false,
          icon: gradientDef('hub-gas') +
            `<circle cx="24" cy="24" r="20" fill="url(#hub-gas)" fill-opacity="0.15" stroke="url(#hub-gas)" stroke-width="2"></circle>` +
            `<path d="M18 30c2-4 10-4 12 0" fill="url(#hub-gas)" fill-opacity="0.3" stroke="url(#hub-gas)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>` +
            `<path d="M20 24c1-2 7-2 8 0" fill="url(#hub-gas)" fill-opacity="0.25" stroke="url(#hub-gas)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>` +
            `<circle cx="24" cy="16" r="2" fill="url(#hub-gas)" fill-opacity="0.55"></circle>`
        },
        {
          id: 'light',
          name: '智能感应灯',
          description: '人体感应 + 环境光线自动控制',
          path: '/device/light',
          online: false,
          icon: gradientDef('hub-light') +
            `<circle cx="24" cy="24" r="20" fill="url(#hub-light)" fill-opacity="0.15" stroke="url(#hub-light)" stroke-width="2"></circle>` +
            `<circle cx="24" cy="22" r="8" fill="url(#hub-light)" fill-opacity="0.25" stroke="url(#hub-light)" stroke-width="2"></circle>` +
            `<line x1="24" y1="32" x2="24" y2="36" stroke="url(#hub-light)" stroke-width="2" stroke-linecap="round"></line>` +
            `<line x1="18" y1="38" x2="30" y2="38" stroke="url(#hub-light)" stroke-width="2" stroke-linecap="round"></line>` +
            `<circle cx="24" cy="22" r="3" fill="url(#hub-light)" fill-opacity="0.55"></circle>`
        },
        {
          id: 'door',
          name: '门禁控制',
          description: '智能门锁状态与开门记录',
          path: '/device/door',
          online: false,
          icon: gradientDef('hub-door') +
            `<circle cx="24" cy="24" r="20" fill="url(#hub-door)" fill-opacity="0.15" stroke="url(#hub-door)" stroke-width="2"></circle>` +
            `<rect x="18" y="14" width="12" height="22" rx="1" fill="url(#hub-door)" fill-opacity="0.25" stroke="url(#hub-door)" stroke-width="2"></rect>` +
            `<circle cx="27" cy="26" r="1.5" fill="url(#hub-door)" fill-opacity="0.65"></circle>` +
            `<path d="M20 42h8" stroke="url(#hub-door)" stroke-width="2" stroke-linecap="round"></path>`
        },
        {
          id: 'ac',
          name: '智能空调',
          description: '运行模式、设定温度远程控制',
          path: '/device/ac',
          online: false,
          icon: gradientDef('hub-ac') +
            `<circle cx="24" cy="24" r="20" fill="url(#hub-ac)" fill-opacity="0.15" stroke="url(#hub-ac)" stroke-width="2"></circle>` +
            `<rect x="12" y="16" width="24" height="12" rx="2" fill="url(#hub-ac)" fill-opacity="0.25" stroke="url(#hub-ac)" stroke-width="2"></rect>` +
            `<line x1="15" y1="22" x2="33" y2="22" stroke="url(#hub-ac)" stroke-width="1.8" stroke-linecap="round"></line>` +
            `<line x1="18" y1="20" x2="21" y2="20" stroke="url(#hub-ac)" stroke-width="1.8" stroke-linecap="round"></line>` +
            `<path d="M18 34l2 4M24 34l2 4M30 34l2 4" stroke="url(#hub-ac)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>`
        },
        {
          id: 'oled',
          name: 'OLED 显示屏',
          description: '远程切换页面 · 点亮/熄灭屏幕',
          path: '/device/oled',
          online: false,
          icon: gradientDef('hub-oled') +
            `<circle cx="24" cy="24" r="20" fill="url(#hub-oled)" fill-opacity="0.15" stroke="url(#hub-oled)" stroke-width="2"></circle>` +
            `<rect x="12" y="16" width="24" height="14" rx="2" fill="url(#hub-oled)" fill-opacity="0.25" stroke="url(#hub-oled)" stroke-width="2"></rect>` +
            `<line x1="14" y1="20" x2="26" y2="20" stroke="url(#hub-oled)" stroke-width="1.5" opacity="0.7"></line>` +
            `<line x1="14" y1="23" x2="22" y2="23" stroke="url(#hub-oled)" stroke-width="1.5" opacity="0.55"></line>` +
            `<line x1="14" y1="26" x2="30" y2="26" stroke="url(#hub-oled)" stroke-width="1.5" opacity="0.7"></line>` +
            `<rect x="22" y="32" width="4" height="2" fill="url(#hub-oled)" fill-opacity="0.55"></rect>`
        },
        {
          id: 'warm-home',
          name: '温馨家的光',
          description: '柔和暖光 · 让家随你而动',
          path: '/',
          online: true,
          isAnimation: true,
          icon: `<defs>` +
            `<linearGradient id="hub-warm" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#B1B5E0"></stop><stop offset="100%" stop-color="#C4C4E8"></stop></linearGradient>` +
            `<radialGradient id="hub-glow" cx="50%" cy="50%" r="45%"><stop offset="0%" stop-color="#B1B5E0" stop-opacity="0.55"></stop><stop offset="60%" stop-color="#B1B5E0" stop-opacity="0.2"></stop><stop offset="100%" stop-color="#B1B5E0" stop-opacity="0"></stop></radialGradient>` +
            `</defs>` +
            `<circle cx="24" cy="24" r="20" fill="url(#hub-glow)" class="animation-icon-glow"></circle>` +
            `<circle cx="24" cy="24" r="20" fill="url(#hub-warm)" fill-opacity="0.15" stroke="url(#hub-warm)" stroke-width="2"></circle>` +
            `<g class="house-svg">` +
              `<path d="M14 26 L14 38 L34 38 L34 26" fill="url(#hub-warm)" fill-opacity="0.25" stroke="url(#hub-warm)" stroke-width="2" stroke-linejoin="round"></path>` +
              `<path d="M12 27 L24 16 L36 27" fill="url(#hub-warm)" fill-opacity="0.3" stroke="url(#hub-warm)" stroke-width="2" stroke-linejoin="round"></path>` +
              `<rect x="22" y="30" width="4" height="8" rx="0.5" class="door-knob" fill="url(#hub-warm)" fill-opacity="0.55"></rect>` +
              `<rect x="16" y="28" width="4" height="4" class="window" fill="url(#hub-warm)" fill-opacity="0.75"></rect>` +
              `<rect x="28" y="28" width="4" height="4" class="window window-right" fill="url(#hub-warm)" fill-opacity="0.75"></rect>` +
            `</g>` +
            `<circle cx="36" cy="16" r="3" class="sun" fill="url(#hub-warm)" fill-opacity="0.4" stroke="url(#hub-warm)" stroke-width="1.8"></circle>` +
            `<g class="cloud cloud-1" opacity="0.55"><ellipse cx="14" cy="34" rx="4" ry="2.2" fill="#B1B5E0" fill-opacity="0.35"></ellipse></g>` +
            `<g class="cloud cloud-2" opacity="0.7"><ellipse cx="37" cy="38" rx="3" ry="1.7" fill="#B1B5E0" fill-opacity="0.35"></ellipse></g>`
        }
      ])

      function updateModuleStatus(statusData) {
        modules.value.forEach((m) => {
          if (statusData[m.id]) {
            m.online = statusData[m.id].online
          }
        })
      }

      function updateSystemConnected() {
        isConnected.value = modules.value.some(m => m.online)
      }

      function connectWebSocket() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
        ws = new WebSocket(`${protocol}//${window.location.host}`)

        ws.onopen = () => {
          console.log('[DeviceHub] WebSocket 已连接')
        }

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data)
            if (msg.type === 'status') {
              updateModuleStatus(msg.data)
              updateSystemConnected()
            }
          } catch (e) {
            console.error('[DeviceHub] 消息解析失败:', e)
          }
        }

        ws.onclose = () => {
          console.log('[DeviceHub] WebSocket 已断开，3秒后重连...')
          isConnected.value = false
          setTimeout(connectWebSocket, 3000)
        }

        ws.onerror = (err) => {
          console.error('[DeviceHub] WebSocket 错误:', err)
        }
      }

      Vue.onMounted(() => {
        connectWebSocket()
      })

      Vue.onBeforeUnmount(() => {
        if (ws) {
          ws.close()
          ws = null
        }
      })

      function goToModule(path) {
        router.push(path)
      }

      function refreshAll() {
        console.log('Refresh all modules')
      }

      function clearAll() {
        console.log('Clear all data')
      }

      return {
        modules,
        isConnected,
        goToModule,
        refreshAll,
        clearAll
      }
    }
  }

  window.DeviceHub = DeviceHub
})()
