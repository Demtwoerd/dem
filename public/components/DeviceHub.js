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
            @click="module.isScene ? openScenePanel() : goToModule(module.path)"
          >
            <div class="device-header">
              <div class="device-icon">
                <svg v-html="module.icon" viewBox="0 0 48 48" fill="none"></svg>
              </div>
              <h3>{{ module.name }}</h3>
            </div>

            <div class="device-preview">
              <p class="preview-text">{{ module.description }}</p>
              <div 
                v-if="module.isScene && currentScene" 
                :class="['scene-active-badge', 'badge-' + currentScene, { 'pending': sceneStatus === 'pending' }]"
                @mouseenter="showOfflineDevicesTooltip($event)"
                @mouseleave="hideTooltip"
              >
                <svg v-if="sceneStatus === 'pending'" viewBox="0 0 24 24" width="16" height="16" fill="none">
                  <path d="M12 2L2 20h20L12 2z" fill="currentColor" opacity="0.25"/>
                  <line x1="12" y1="9" x2="12" y2="13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                  <circle cx="12" cy="17" r="1.5" fill="currentColor"/>
                </svg>
                <svg v-else viewBox="0 0 24 24" width="16" height="16" fill="none">
                  <circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.2"/>
                  <polyline points="8 12 11 15 16 9" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                {{ t(getCurrentSceneName()) }}
              </div>
              <div v-if="module.isScene && sceneStatus === 'pending'" class="scene-pending-tip">
                {{ t('scene.pending_tip') }}
              </div>
            </div>

            <div class="device-footer">
              <span :class="['status-tag', module.online ? 'connected' : 'disconnected']">
                {{ module.online ? t('common.online') : t('common.offline') }}
              </span>
              <template v-if="module.isScene && currentScene && sceneStatus === 'pending'">
                <button :class="['btn', 'btn-primary', { 'btn-loading': isRetrying }]" @click.stop="retryScene()" :disabled="isRetrying">
                  {{ isRetrying ? t('scene.retrying') : t('scene.retry') }}
                  <svg v-if="!isRetrying" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="9 18 15 12 9 6"></polyline>
                  </svg>
                  <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin-animation">
                    <circle cx="12" cy="12" r="10" stroke-linecap="round"></circle>
                  </svg>
                </button>
                <button class="btn btn-outline" @click.stop="cancelScene()">
                  {{ t('scene.cancel') }}
                </button>
              </template>
              <button
                v-else
                :class="['btn', module.online ? 'btn-warm' : 'btn-primary']"
                @click.stop="module.isScene ? openScenePanel() : goToModule(module.path)"
              >
                {{ module.isScene ? t('devhub.scene_enter') : t('devhub.enter_module') }}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
              </button>
            </div>
          </div>
        </div>

        <div v-if="showScenePanel" class="scene-modal-overlay" @click="closeScenePanel">
          <div class="scene-modal" @click.stop>
            <div class="scene-modal-header">
              <h3>{{ t('scene.title') }}</h3>
              <button class="scene-modal-close" @click="closeScenePanel">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div class="scene-modal-grid">
              <div
                v-for="scene in scenes"
                :key="scene.id"
                :class="['scene-modal-card', 'scene-card-' + scene.id, { active: activeScene === scene.id, disabled: !isConnected }]"
                @click="executeScene(scene.id)"
                @mouseenter="showTooltip($event, scene.detailKey)"
                @mouseleave="hideTooltip"
                @mousemove="(e) => { tooltipPosition.x = e.clientX + 15; tooltipPosition.y = e.clientY + 15; }"
              >
                <div class="scene-modal-icon"><svg v-html="scene.icon" viewBox="0 0 48 48" fill="none"></svg></div>
                <div class="scene-modal-name">{{ t(scene.nameKey) }}</div>
                <div class="scene-modal-desc">{{ t(scene.descKey) }}</div>
                <div v-if="activeScene === scene.id" class="scene-modal-status">{{ t('scene.executing') }}</div>
              </div>
            </div>
          </div>
        </div>

        <div
          v-if="tooltipVisible"
          class="scene-tooltip"
          :style="{ left: tooltipPosition.x + 'px', top: tooltipPosition.y + 'px' }"
        >
          <div class="tooltip-header">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="12" cy="12" r="10"></circle>
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
              <line x1="12" y1="17" x2="12.01" y2="17"></line>
            </svg>
            <span>{{ t('common.tips') }}</span>
          </div>
          <div class="tooltip-body">{{ tooltipContent }}</div>
        </div>

        <div v-if="sceneAlertVisible" class="scene-alert-overlay" @click="hideSceneAlert">
          <div class="scene-alert" :class="['alert-' + sceneAlertType]" @click.stop>
            <div class="alert-icon">
              <svg v-if="sceneAlertType === 'error'" viewBox="0 0 48 48" fill="none">
                <defs><linearGradient id="alert-error-gradient" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#B87A9A"></stop><stop offset="100%" stop-color="#9A6A8A"></stop></linearGradient></defs>
                <circle cx="24" cy="24" r="18" fill="none" stroke="url(#alert-error-gradient)" stroke-width="2.5"></circle>
                <path d="M24 16v12" stroke="url(#alert-error-gradient)" stroke-width="3" stroke-linecap="round"></path>
                <circle cx="24" cy="32" r="2.5" fill="url(#alert-error-gradient)"></circle>
              </svg>
              <svg v-else viewBox="0 0 48 48" fill="none">
                <defs><linearGradient id="alert-success-gradient" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#7A9AB8"></stop><stop offset="100%" stop-color="#6A8A9A"></stop></linearGradient></defs>
                <circle cx="24" cy="24" r="18" fill="none" stroke="url(#alert-success-gradient)" stroke-width="2.5"></circle>
                <path d="M16 24l6 6 12-12" stroke="url(#alert-success-gradient)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path>
              </svg>
            </div>
            <div class="alert-content">
              <div class="alert-title">{{ sceneAlertType === 'error' ? t('common.error') : t('common.success') }}</div>
              <div class="alert-message">{{ sceneAlertMessage }}</div>
            </div>
            <button class="alert-close" @click="hideSceneAlert">
              <svg viewBox="0 0 24 24" fill="none">
                <defs><linearGradient id="alert-close-gradient" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#9A8A8A"></stop><stop offset="100%" stop-color="#7A7A7A"></stop></linearGradient></defs>
                <line x1="18" y1="6" x2="6" y2="18" stroke="url(#alert-close-gradient)" stroke-width="1.8" stroke-linecap="round"></line>
                <line x1="6" y1="6" x2="18" y2="18" stroke="url(#alert-close-gradient)" stroke-width="1.8" stroke-linecap="round"></line>
              </svg>
            </button>
          </div>
        </div>
      </div>
    `,
    setup() {
      function t(key, params) { return window.I18N ? window.I18N.t(key, params) : key }
      const isConnected = Vue.ref(false)
      const router = VueRouter.useRouter()
      let ws = null

      const sceneColors = {
        'scene-sleep': ['#9B95C5', '#7B75A5'],
        'scene-leave': ['#E8E8F0', '#D8D8E8'],
        'scene-home': ['#F7B8A8', '#E8A088'],
        'scene-wake': ['#F5D76E', '#E8C45A'],
        'scene-eco': ['#8FD9A8', '#7BC492'],
        'scene-guest': ['#B8B5E0', '#9895C0']
      }
      const gradientDef = (id) => {
        const colors = sceneColors[id] || ['#B1B5E0', '#C4C4E8']
        return `<defs><linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${colors[0]}"></stop><stop offset="100%" stop-color="${colors[1]}"></stop></linearGradient></defs>`
      }

      const moduleBase = Vue.reactive([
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
          id: 'scene',
          nameKey: 'devhub.scene_name',
          descKey: 'devhub.scene_desc',
          path: '',
          online: true,
          isScene: true,
          icon: gradientDef('hub-scene') +
            `<circle cx="24" cy="24" r="20" fill="url(#hub-scene)" fill-opacity="0.15" stroke="url(#hub-scene)" stroke-width="2"></circle>` +
            `<polygon points="24,8 32,20 32,20 28,36 20,36 16,20 16,20" fill="url(#hub-scene)" fill-opacity="0.3" stroke="url(#hub-scene)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></polygon>` +
            `<circle cx="24" cy="24" r="3" fill="url(#hub-scene)" fill-opacity="0.55"></circle>`
        }
      ])

      const modules = Vue.computed(() => moduleBase.map((m) => ({
        ...m,
        name: t(m.nameKey),
        description: t(m.descKey),
        isScene: m.isScene || false
      })))

      const activeScene = Vue.ref(null)
      const showScenePanel = Vue.ref(false)
      const currentScene = Vue.ref(null)
      const sceneStatus = Vue.ref(null)
      const offlineDevices = Vue.ref([])
      const isRetrying = Vue.ref(false)
      const tooltipVisible = Vue.ref(false)
      const tooltipContent = Vue.ref('')
      const tooltipPosition = Vue.ref({ x: 0, y: 0 })
      const sceneAlertVisible = Vue.ref(false)
      const sceneAlertMessage = Vue.ref('')
      const sceneAlertType = Vue.ref('error')
      let modeTimeout = null

      const scenes = [
        { id: 'sleep', nameKey: 'scene.sleep', descKey: 'scene.sleep_desc', detailKey: 'scene.sleep_detail', icon: gradientDef('scene-sleep') + '<circle cx="24" cy="24" r="20" fill="url(#scene-sleep)" fill-opacity="0.15" stroke="url(#scene-sleep)" stroke-width="2"></circle><path d="M16 24h4M28 24h-4" stroke="url(#scene-sleep)" stroke-width="2.5" stroke-linecap="round"></path><path d="M24 18v8" stroke="url(#scene-sleep)" stroke-width="2" stroke-linecap="round"></path><circle cx="16" cy="22" r="2" fill="url(#scene-sleep)" fill-opacity="0.55"></circle><circle cx="32" cy="22" r="2" fill="url(#scene-sleep)" fill-opacity="0.55"></circle>' },
        { id: 'leave', nameKey: 'scene.leave', descKey: 'scene.leave_desc', detailKey: 'scene.leave_detail', icon: gradientDef('scene-leave') + '<circle cx="24" cy="24" r="20" fill="url(#scene-leave)" fill-opacity="0.15" stroke="url(#scene-leave)" stroke-width="2"></circle><rect x="16" y="14" width="16" height="22" rx="2" fill="url(#scene-leave)" fill-opacity="0.2" stroke="url(#scene-leave)" stroke-width="2"></rect><path d="M28 18v8" stroke="url(#scene-leave)" stroke-width="2" stroke-linecap="round"></path><circle cx="28" cy="22" r="1.5" fill="url(#scene-leave)" fill-opacity="0.55"></circle>' },
        { id: 'home', nameKey: 'scene.home', descKey: 'scene.home_desc', detailKey: 'scene.home_detail', icon: gradientDef('scene-home') + '<circle cx="24" cy="24" r="20" fill="url(#scene-home)" fill-opacity="0.15" stroke="url(#scene-home)" stroke-width="2"></circle><path d="M14 28l10-10 10 10" stroke="url(#scene-home)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></path><rect x="16" y="28" width="16" height="12" rx="1" fill="url(#scene-home)" fill-opacity="0.2" stroke="url(#scene-home)" stroke-width="2"></rect><rect x="22" y="32" width="4" height="8" rx="0.5" fill="url(#scene-home)" fill-opacity="0.3"></rect>' },
        { id: 'wake', nameKey: 'scene.wake', descKey: 'scene.wake_desc', detailKey: 'scene.wake_detail', icon: gradientDef('scene-wake') + '<circle cx="24" cy="24" r="20" fill="url(#scene-wake)" fill-opacity="0.15" stroke="url(#scene-wake)" stroke-width="2"></circle><circle cx="24" cy="20" r="8" fill="url(#scene-wake)" fill-opacity="0.3" stroke="url(#scene-wake)" stroke-width="2"></circle><path d="M24 12v-4M32 20h4M24 28v4M16 20h-4" stroke="url(#scene-wake)" stroke-width="2" stroke-linecap="round"></path><path d="M30 14l2-2M32 20l4 0M30 26l2 2M24 28l0 4M18 26l-2 2M16 20l-4 0M18 14l-2-2" stroke="url(#scene-wake)" stroke-width="1.5" stroke-linecap="round" opacity="0.6"></path>' },
        { id: 'eco', nameKey: 'scene.eco', descKey: 'scene.eco_desc', detailKey: 'scene.eco_detail', icon: gradientDef('scene-eco') + '<circle cx="24" cy="24" r="20" fill="url(#scene-eco)" fill-opacity="0.15" stroke="url(#scene-eco)" stroke-width="2"></circle><path d="M24 36c-6 0-10-4-10-10v-2c0-4 4-8 10-8s10 4 10 8v2c0 6-4 10-10 10z" fill="url(#scene-eco)" fill-opacity="0.2" stroke="url(#scene-eco)" stroke-width="2"></path><path d="M24 20v16" stroke="url(#scene-eco)" stroke-width="2" stroke-linecap="round"></path><path d="M24 24l-6 4M24 28l6 2M24 32l-4 2" stroke="url(#scene-eco)" stroke-width="1.8" stroke-linecap="round"></path>' },
        { id: 'guest', nameKey: 'scene.guest', descKey: 'scene.guest_desc', detailKey: 'scene.guest_detail', icon: gradientDef('scene-guest') + '<circle cx="24" cy="24" r="20" fill="url(#scene-guest)" fill-opacity="0.15" stroke="url(#scene-guest)" stroke-width="2"></circle><circle cx="20" cy="20" r="6" fill="url(#scene-guest)" fill-opacity="0.2" stroke="url(#scene-guest)" stroke-width="2"></circle><circle cx="28" cy="20" r="6" fill="url(#scene-guest)" fill-opacity="0.2" stroke="url(#scene-guest)" stroke-width="2"></circle><rect x="16" y="28" width="16" height="10" rx="1" fill="url(#scene-guest)" fill-opacity="0.2" stroke="url(#scene-guest)" stroke-width="2"></rect>' }
      ]

      function openScenePanel() {
        showScenePanel.value = true
      }

      function closeScenePanel() {
        showScenePanel.value = false
        hideTooltip()
      }

      function getCurrentSceneName() {
        const scene = scenes.find(s => s.id === currentScene.value)
        return scene ? scene.nameKey : ''
      }

      function showTooltip(event, detailKey) {
        tooltipContent.value = t(detailKey)
        tooltipPosition.value = {
          x: event.clientX + 15,
          y: event.clientY + 15
        }
        tooltipVisible.value = true
      }

      function hideTooltip() {
        tooltipVisible.value = false
      }

      function showOfflineDevicesTooltip(event) {
        if (sceneStatus.value !== 'pending' || offlineDevices.value.length === 0) {
          tooltipVisible.value = false
          return
        }
        const deviceNames = offlineDevices.value.map(d => {
          if (d === 'door') return t('mod.door') || '门禁'
          if (d === 'ac') return t('mod.ac') || '空调'
          if (d === 'light') return t('mod.light') || '灯光'
          return d
        }).join('\n')
        tooltipContent.value = t('scene.offline_devices_detail', { devices: deviceNames }) || `未响应设备：\n${deviceNames}`
        tooltipPosition.value = {
          x: event.clientX + 15,
          y: event.clientY + 15
        }
        tooltipVisible.value = true
      }

      function executeScene(sceneId) {
        if (!isConnected.value) return
        activeScene.value = sceneId
        currentScene.value = sceneId
        sceneStatus.value = null
        offlineDevices.value = []
        const message = {
          type: 'mode',
          mode: sceneId
        }
        window.webSocketService.send(message)
        if (modeTimeout) clearTimeout(modeTimeout)
        modeTimeout = setTimeout(() => {
          isRetrying.value = false
          activeScene.value = null
          sceneStatus.value = 'pending'
          offlineDevices.value = ['door', 'ac', 'light']
          showSceneAlert(t('scene.timeout_error') || '模式执行超时，请检查网络连接', 'error')
        }, 5000)
      }

      function cancelScene() {
        currentScene.value = null
        sceneStatus.value = null
        offlineDevices.value = []
        hideTooltip()
      }

      function retryScene() {
        if (isRetrying.value || !currentScene.value) return
        isRetrying.value = true
        activeScene.value = currentScene.value
        offlineDevices.value = []
        const message = {
          type: 'mode',
          mode: currentScene.value
        }
        window.webSocketService.send(message)
        if (modeTimeout) clearTimeout(modeTimeout)
        modeTimeout = setTimeout(() => {
          isRetrying.value = false
          activeScene.value = null
          sceneStatus.value = 'pending'
          offlineDevices.value = ['door', 'ac', 'light']
          showSceneAlert(t('scene.timeout_error') || '模式执行超时，请检查网络连接', 'error')
        }, 5000)
      }

      function showSceneAlert(message, type) {
        sceneAlertMessage.value = message
        sceneAlertType.value = type
        sceneAlertVisible.value = true
        setTimeout(() => {
          sceneAlertVisible.value = false
        }, 5000)
      }

      function hideSceneAlert() {
        sceneAlertVisible.value = false
      }

      function updateModuleStatus(statusData) {
        moduleBase.forEach((m) => {
          if (m.isScene) {
            m.online = true
            window.deviceStateService.setOnline(m.id, true)
          } else if (statusData[m.id]) {
            m.online = statusData[m.id].online
            window.deviceStateService.setOnline(m.id, statusData[m.id].online)
          }
        })
      }

      function updateSystemConnected() {
        isConnected.value = moduleBase.some(m => m.online)
      }

      function handleMessage(msg) {
        if (msg.type === 'status') {
          updateModuleStatus(msg.data)
          updateSystemConnected()
        } else if (msg.type === 'mode-result') {
          if (modeTimeout) {
            clearTimeout(modeTimeout)
            modeTimeout = null
          }
          isRetrying.value = false
          activeScene.value = null
          if (msg.success) {
            sceneStatus.value = 'active'
            closeScenePanel()
          } else {
            sceneStatus.value = 'pending'
            offlineDevices.value = msg.offlineDevices || []
            let message = ''
            if (msg.offlineDevices && msg.offlineDevices.length > 0) {
              const deviceNames = msg.offlineDevices.map(d => {
                if (d === 'door') return t('mod.door') || '门禁'
                if (d === 'ac') return t('mod.ac') || '空调'
                if (d === 'light') return t('mod.light') || '灯光'
                return d
              }).join(', ')
              message = t('scene.offline_devices', { devices: deviceNames }) || `离线设备：${deviceNames}`
            }
            if (msg.failCount > 0 && !message) {
              message = t('scene.execution_failed', { count: msg.failCount }) || `${msg.failCount}条命令未成功发送`
            }
            showSceneAlert(message || t('scene.execution_failed') || '模式执行失败', 'error')
          }
        }
      }

      function handleOnlineChange(moduleId, online) {
        const module = moduleBase.find(m => m.id === moduleId)
        if (module) {
          module.online = online
          updateSystemConnected()
        }
      }

      function handleStateUpdated(msg) {
        if (msg.data.scene) {
          const sceneState = msg.data.scene;
          if (sceneState.mode !== undefined) {
            currentScene.value = sceneState.mode;
          }
          if (sceneState.status !== undefined) {
            sceneStatus.value = sceneState.status;
            if (sceneState.status === 'active') {
              closeScenePanel();
            }
          }
        }
      }

      Vue.onMounted(() => {
        window.webSocketService.connect()
        window.webSocketService.on('message', handleMessage)
        window.webSocketService.on('state-updated', handleStateUpdated)

        moduleBase.forEach(m => {
          if (m.isScene) {
            m.online = true
            window.deviceStateService.setOnline(m.id, true)
          } else {
            m.online = window.deviceStateService.getOnline(m.id)
            window.deviceStateService.on(m.id, 'online', (online) => handleOnlineChange(m.id, online))
          }
        })
        updateSystemConnected()
      })

      Vue.onBeforeUnmount(() => {
        window.webSocketService.off('message', handleMessage)
        window.webSocketService.off('state-updated', handleStateUpdated)
        moduleBase.forEach(m => {
          if (!m.isScene) {
            window.deviceStateService.off(m.id, 'online')
          }
        })
      })

      function goToModule(path) {
        router.push(path)
      }

      function refreshAll() {
        const moduleIds = ['temp-humidity', 'gas', 'light', 'door', 'ac']
        moduleIds.forEach(id => {
          window.webSocketService.send({ type: 'refresh', module: id })
        })
      }

      function clearAll() {
        window.webSocketService.send({ type: 'clear' })
      }

      return {
        modules,
        isConnected,
        showScenePanel,
        scenes,
        activeScene,
        currentScene,
        sceneStatus,
        offlineDevices,
        isRetrying,
        tooltipVisible,
        tooltipContent,
        tooltipPosition,
        sceneAlertVisible,
        sceneAlertMessage,
        sceneAlertType,
        t,
        goToModule,
        refreshAll,
        clearAll,
        openScenePanel,
        closeScenePanel,
        executeScene,
        cancelScene,
        retryScene,
        getCurrentSceneName,
        showTooltip,
        hideTooltip,
        showOfflineDevicesTooltip,
        showSceneAlert,
        hideSceneAlert
      }
    }
  }

  window.DeviceHub = DeviceHub
})()
