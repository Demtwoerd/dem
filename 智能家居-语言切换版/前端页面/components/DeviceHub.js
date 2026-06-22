(function() {
  const DeviceHub = {
    template: `
      <div class="device-hub-page">
        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>{{ t('devhub.title') }}</h2>
              <p>{{ t('devhub.subtitle') }}</p>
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
                {{ t('devhub.refresh_all') }}
              </button>
              <button
                @click="clearAll"
                class="btn btn-warning"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <path d="M8 12h8" stroke-linecap="round"></path>
                </svg>
                {{ t('devhub.clear_all') }}
              </button>
            </div>
          </div>
        </div>

        <div class="status-card">
          <div class="status-row">
            <span :class="['status-tag', isConnected ? 'connected' : 'disconnected']">
              {{ isConnected ? t('common.system_online') : t('common.partial_offline') }}
            </span>
            <span class="status-text">共 {{ modules.length }} {{ t('common.modules') }}</span>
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
                {{ module.online ? t('common.online') : t('common.offline') }}
              </span>
              <button
                :class="['btn', module.online ? 'btn-warm' : 'btn-primary']"
                @click.stop="goToModule(module.path)"
              >
                {{ t('devhub.enter_module') }}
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
      function t(key, params) { return window.I18N ? window.I18N.t(key, params) : key }
      const isConnected = Vue.ref(false)
      const router = VueRouter.useRouter()
      let ws = null

      // 统一图标渐变: B1B5E0 -> C4C4E8 (冷紫 -> 淡紫)
      const gradientDef = (id) => `<defs><linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#B1B5E0"></stop><stop offset="100%" stop-color="#C4C4E8"></stop></linearGradient></defs>`

      const moduleBase = [
        {
          id: 'temp-humidity',
          nameKey: 'devhub.temp_humidity_name',
          descKey: 'devhub.temp_humidity_desc',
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
          nameKey: 'devhub.gas_name',
          descKey: 'devhub.gas_desc',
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
          nameKey: 'devhub.light_name',
          descKey: 'devhub.light_desc',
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
          nameKey: 'devhub.door_name',
          descKey: 'devhub.door_desc',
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
          nameKey: 'devhub.ac_name',
          descKey: 'devhub.ac_desc',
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
          nameKey: 'devhub.oled_name',
          descKey: 'devhub.oled_desc',
          path: '/device/oled',
          online: false,
          icon: gradientDef('hub-oled') +
            `<circle cx="24" cy="24" r="20" fill="url(#hub-oled)" fill-opacity="0.15" stroke="url(#hub-oled)" stroke-width="2"></circle>` +
            `<rect x="12" y="16" width="24" height="14" rx="2" fill="url(#hub-oled)" fill-opacity="0.25" stroke="url(#hub-oled)" stroke-width="2"></rect>` +
            `<line x1="14" y1="20" x2="26" y2="20" stroke="url(#hub-oled)" stroke-width="1.5" opacity="0.7"></line>` +
            `<line x1="14" y1="23" x2="22" y2="23" stroke="url(#hub-oled)" stroke-width="1.5" opacity="0.55"></line>` +
            `<line x1="14" y1="26" x2="30" y2="26" stroke="url(#hub-oled)" stroke-width="1.5" opacity="0.7"></line>` +
            `<rect x="22" y="32" width="4" height="2" fill="url(#hub-oled)" fill-opacity="0.55"></rect>`
        }
      ]

      const modules = Vue.computed(() => moduleBase.map((m) => ({
        ...m,
        name: t(m.nameKey),
        description: t(m.descKey)
      })))

      function updateModuleStatus(statusData) {
        moduleBase.forEach((m) => {
          if (statusData[m.id]) {
            m.online = statusData[m.id].online
          }
        })
      }

      function updateSystemConnected() {
        isConnected.value = moduleBase.some(m => m.online)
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
        t,
        goToModule,
        refreshAll,
        clearAll
      }
    }
  }

  window.DeviceHub = DeviceHub
})()
