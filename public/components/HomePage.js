﻿﻿﻿﻿﻿﻿﻿﻿(function() {
  const HomePage = {
    template: `
      <div class="home-page-v2">
        <!-- 顶部标题栏 -->
        <div class="page-header-v2">
          <div class="header-left-v2">
            <h1>{{ t('home.title') }}</h1>
            <p>{{ t('home.subtitle') }}</p>
          </div>
          <div class="header-right-v2">
            <span :class="['header-status-v2', { 'connected': isConnected, 'disconnected': !isConnected }]">
              <span class="status-dot-v2"></span>
              {{ isConnected ? t('home.ws_connected') : t('home.ws_disconnected') }}
            </span>
            <span class="time-display-v2">{{ currentTime }}</span>
          </div>
        </div>

        <!-- 次要区域：其他3个模块的小卡片摘要 -->
        <div class="summary-row">
          <div
            v-for="mod in summaryModules"
            :key="mod.id"
            class="summary-card"
            @click="openDetailModal(mod)"
          >
            <div class="summary-icon" :style="{ background: mod.iconBg }">
              <svg v-html="mod.icon"></svg>
            </div>
            <div class="summary-info">
              <div class="summary-name-row">
                <span class="summary-name">{{ mod.name }}</span>
                <span :class="['mini-status', mod.online ? 'online' : 'offline']">
                  {{ mod.online ? t('common.connected') : t('common.disconnected') }}
                </span>
              </div>
              <div :class="['summary-value', { 'has-data': mod.latestData }]">
                {{ mod.displayValue }}
                <span v-if="mod.latestData" class="summary-trend">· {{ t('home.just_updated') }}</span>
              </div>
              <div class="summary-meter">
                <span v-for="n in 8" :key="n" class="meter-bar" :class="n <= mod.trendBars ? 'active' : ''"></span>
              </div>
            </div>
          </div>
        </div>

        <!-- 数据详情弹窗 -->
        <div v-if="showDetailModal" class="modal-overlay" @click.self="closeDetailModal">
          <div class="modal-content">
            <div class="modal-header">
              <div class="modal-title-row">
                <div class="modal-icon" :style="{ background: activeModule ? activeModule.iconBg : '' }">
                  <svg v-if="activeModule" v-html="activeModule.icon"></svg>
                </div>
                <div class="modal-title">
                  <h2>{{ activeModule ? activeModule.name : '' }}</h2>
                  <span :class="['status-pill-v2', activeModule && activeModule.online ? 'online' : 'offline']">
                    {{ activeModule && activeModule.online ? t('common.connected') : t('common.disconnected') }}
                  </span>
                </div>
              </div>
              <button class="modal-close-btn" @click="closeDetailModal">×</button>
            </div>

            <div class="modal-body">
              <div v-if="activeModule && activeModule.latestData" class="data-section">
                <div class="data-header">{{ t('home.popup_data_header') }}</div>
                <div class="data-grid">
                  <div class="data-row">
                    <span class="data-label">{{ t('home.popup_show_value') }}</span>
                    <span class="data-value highlight">{{ activeModule.displayValue }}</span>
                  </div>
                  <div class="data-row">
                    <span class="data-label">{{ t('home.popup_update_time') }}</span>
                    <span class="data-value">{{ formatModuleTime(activeModule.latestData) }}</span>
                  </div>
                  <div class="data-row">
                    <span class="data-label">{{ t('home.popup_msg_type') }}</span>
                    <span class="data-value">{{ activeModule.latestData.type || 'sensor' }}</span>
                  </div>
                </div>

                <div class="data-detail-block">
                  <div class="detail-header">{{ t('home.popup_raw') }}</div>
                  <div class="detail-json">{{ formatJson(activeModule.latestData.payload) }}</div>
                </div>
              </div>

              <div v-else class="empty-state">
                <div class="empty-icon">📡</div>
                <div class="empty-title">{{ t('common.no_data') }}</div>
                <div class="empty-desc">{{ t('home.empty_desc') }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 主内容区：门禁和空调的大卡片 -->
        <div class="main-cards-row">
          <!-- 门禁控制大卡片 -->
          <div class="big-card door-card" @click.stop="goToModule('/device/door')">
            <div class="big-card-header">
              <div class="big-card-icon" :style="{ background: doorModule.iconBg }">
                <svg v-html="doorModule.icon"></svg>
              </div>
              <div class="big-card-title">
                <h2>{{ t('home.door_title') }}</h2>
                <div class="card-meta">
                  <span :class="['status-pill-v2', doorModule.online ? 'online' : 'offline']">
                    {{ doorModule.online ? t('common.connected') : t('common.disconnected') }}
                  </span>
                  <span class="card-slogan">{{ t('home.door_subtitle') }}</span>
                </div>
              </div>
              <div class="card-stats">
                <div class="stat-item">
                  <span class="stat-label">{{ t('home.door_today') }}</span>
                  <span class="stat-value">{{ doorRecords.length || 0 }}</span>
                </div>
              </div>
            </div>

            <div class="big-card-body">
              <div class="info-row">
                <span class="info-label">{{ t('home.door_status') }}</span>
                <span class="info-value">{{ doorLockState }}</span>
              </div>

              <div class="info-row">
                <span class="info-label">{{ t('home.door_method') }}</span>
                <span class="info-value">{{ doorMethod }}</span>
              </div>

              <div class="records-section">
                <div class="records-title">{{ t('home.door_recent') }}</div>
                <div class="records-list-scroll">
                  <div v-for="(record, idx) in doorRecords" :key="idx" class="record-item">
                    <span class="record-time">{{ record.time }}</span>
                    <span class="record-method">{{ record.method }}</span>
                    <span class="record-user">{{ record.user }}</span>
                  </div>
                  <div v-if="!doorRecords.length" class="record-empty">{{ t('home.door_no_record') }}</div>
                </div>
              </div>

              <div class="action-buttons door-action-fixed">
                <button class="action-btn primary-btn" @click.stop="doOpenDoor" :disabled="isSendingDoor">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 2l0 20M2 12l20 0" stroke-linecap="round"></path>
                  </svg>
                  {{ isSendingDoor ? t('home.door_sending_btn') : t('home.door_open_btn') }}
                </button>
                <button class="action-btn secondary-btn" @click.stop="goToModule('/device/door')">
                  {{ t('home.door_view_all') }}
                </button>
              </div>
              <!-- 正在发送中：旋转齿轮图标 + 浅紫底 -->
              <div v-if="doorControlMessage && doorControlSuccess === null" style="margin-top:10px; padding:10px 14px; border-radius:12px; font-size:13px; background:linear-gradient(135deg, rgba(177,181,224,0.18), rgba(196,196,232,0.12)); border:1px solid rgba(177,181,224,0.30); color:#4A4A6A; display:flex; align-items:center; gap:10px;">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#6A70B8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="animation:spin 1.4s linear infinite; flex-shrink:0;">
                  <circle cx="12" cy="12" r="3" fill="#6A70B8" fill-opacity="0.2"></circle>
                  <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"></path>
                </svg>
                <span style="font-weight:500;">{{ doorControlMessage }}</span>
              </div>
              <!-- 成功：对勾盾牌图标 + 冷紫底 -->
              <div v-else-if="doorControlMessage && doorControlSuccess === true" style="margin-top:10px; padding:10px 14px; border-radius:12px; font-size:13px; background:linear-gradient(135deg, rgba(177,181,224,0.22), rgba(142,148,210,0.16)); border:1px solid rgba(142,148,210,0.38); color:#3A3F6A; display:flex; align-items:center; gap:10px; box-shadow:0 2px 8px rgba(142,148,210,0.15);">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" style="flex-shrink:0;">
                  <defs>
                    <linearGradient id="door-success-g" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#6A70B8"></stop>
                      <stop offset="100%" stop-color="#8E94D2"></stop>
                    </linearGradient>
                  </defs>
                  <path d="M12 2 L21 6 v6 c0 5 -4 9 -9 10 C7 21 3 17 3 12 V6 Z" fill="url(#door-success-g)" fill-opacity="0.22" stroke="url(#door-success-g)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path>
                  <polyline points="7.5 12.5 11 16 17 9.5" fill="none" stroke="#5A64B0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"></polyline>
                </svg>
                <span style="font-weight:600;">{{ doorControlMessage }}</span>
              </div>
              <!-- 失败/超时：警告三角图标 + 暖橙浅底 -->
              <div v-else-if="doorControlMessage && doorControlSuccess === false" style="margin-top:10px; padding:10px 14px; border-radius:12px; font-size:13px; background:linear-gradient(135deg, rgba(247,184,168,0.20), rgba(232,196,196,0.14)); border:1px solid rgba(232,196,196,0.42); color:#7A4A3A; display:flex; align-items:center; gap:10px;">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" style="flex-shrink:0;">
                  <path d="M12 3 L22 20 H2 Z" fill="#E8A594" fill-opacity="0.28" stroke="#E8A594" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path>
                  <line x1="12" y1="9" x2="12" y2="14" stroke="#C97A5A" stroke-width="2.2" stroke-linecap="round"></line>
                  <circle cx="12" cy="17" r="1.2" fill="#C97A5A"></circle>
                </svg>
                <span style="font-weight:500;">{{ doorControlMessage }}</span>
              </div>
            </div>
          </div>

          <!-- 智能空调大卡片 -->
          <div class="big-card ac-card" @click.stop="goToModule('/device/ac')">
            <div class="big-card-header">
              <div class="big-card-icon" :style="{ background: acModule.iconBg }">
                <svg v-html="acModule.icon"></svg>
              </div>
              <div class="big-card-title">
                <h2>{{ t('home.ac_title') }}</h2>
                <div class="card-meta">
                  <span :class="['status-pill-v2', acModule.online ? 'online' : 'offline']">
                    {{ acModule.online ? t('common.connected') : t('common.disconnected') }}
                  </span>
                  <span class="card-slogan">{{ t('home.ac_subtitle') }}</span>
                </div>
              </div>
              <div class="card-stats">
                <div class="stat-item">
                  <span class="stat-label">{{ t('home.ac_env_temp') }}</span>
                  <span class="stat-value big-temp">{{ acCurrentTemp }}°C</span>
                </div>
              </div>
            </div>

            <div class="big-card-body ac-card-body">
              <div class="ac-info-section">
                <div class="info-row">
                  <span class="info-label">{{ t('home.ac_power') }}</span>
                  <span class="info-value">{{ acPower }}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">{{ t('home.ac_mode') }}</span>
                  <span class="info-value">{{ acModeText }}</span>
                </div>
              </div>

              <div class="ac-control-section">
                <div class="temp-control">
                  <button class="temp-btn minus-btn" @click.stop="adjustTemp(-1)">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                      <path d="M5 12h14" stroke-linecap="round"></path>
                    </svg>
                  </button>
                  <div class="temp-display">
                    <span class="temp-num">{{ acTargetTemp }}</span>
                    <span class="temp-unit">°C</span>
                  </div>
                  <button class="temp-btn plus-btn" @click.stop="adjustTemp(1)">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                      <path d="M12 5l0 14M5 12l14 0" stroke-linecap="round"></path>
                    </svg>
                  </button>
                </div>

                <div class="action-buttons">
                  <button class="action-btn mode-btn" @click.stop="switchAcMode">
                    {{ t('home.ac_switch', { m: acModeText }) }}
                  </button>
                  <button class="action-btn secondary-btn" @click.stop="goToModule('/device/ac')">
                    {{ t('home.ac_detail') }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 底部系统概览 -->
        <div class="overview-row">
          <div class="overview-item">
            <div class="overview-icon" style="background: linear-gradient(135deg, rgba(177,181,224,0.2), rgba(196,196,232,0.12));">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#878CB5" stroke-width="1.8" stroke-linecap="round">
                <rect x="3" y="4" width="18" height="12" rx="2"></rect>
                <line x1="8" y1="20" x2="16" y2="20"></line>
                <line x1="12" y1="16" x2="12" y2="20"></line>
              </svg>
            </div>
            <div class="overview-info">
              <div class="overview-label">{{ t('home.overview_online') }}</div>
              <div class="overview-value">{{ onlineCount }}<span class="overview-unit">/ 5</span></div>
            </div>
          </div>

          <div class="overview-item">
            <div class="overview-icon" style="background: linear-gradient(135deg, rgba(232,196,196,0.2), rgba(247,184,168,0.12));">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#C88D7A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="4"></circle>
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"></path>
              </svg>
            </div>
            <div class="overview-info">
              <div class="overview-label">{{ t('home.overview_env_temp') }}</div>
              <div v-if="acCurrentTemp !== '--'" class="overview-value">{{ acCurrentTemp }}<span class="overview-unit">°C</span></div>
              <div v-else class="overview-value overview-empty">{{ t('common.no_data') }}</div>
            </div>
          </div>

          <div class="overview-item">
            <div class="overview-icon" style="background: linear-gradient(135deg, rgba(177,181,224,0.2), rgba(196,196,232,0.12));">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#878CB5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <rect x="4" y="10" width="16" height="10" rx="2"></rect>
                <path d="M8 10V7a4 4 0 018 0v3"></path>
                <circle cx="12" cy="15" r="1.2" fill="#878CB5" stroke="none"></circle>
              </svg>
            </div>
            <div class="overview-info">
              <div class="overview-label">{{ t('home.overview_door') }}</div>
              <div v-if="doorRecords.length > 0" class="overview-value">{{ doorRecords.length }}</div>
              <div v-else class="overview-value overview-empty">{{ t('common.no_data') }}</div>
            </div>
          </div>

          <div class="overview-item">
            <div class="overview-icon" :class="isSendingDoor ? 'pulse' : ''" style="background: linear-gradient(135deg, rgba(247,184,168,0.24), rgba(232,196,196,0.12));">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#C88D7A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 2a6 6 0 016 6c0 4-6 10-6 10S6 12 6 8a6 6 0 016-6z"></path>
                <circle cx="12" cy="8" r="1.8" fill="#C88D7A" stroke="none"></circle>
              </svg>
            </div>
            <div class="overview-info">
              <div class="overview-label">{{ t('home.overview_door_status') }}</div>
              <div v-if="doorModule.latestData" class="overview-value"><span :class="['status-pill-v2', doorModule.online ? 'online' : 'offline']">{{ doorLockState }}</span></div>
              <div v-else class="overview-value overview-empty">{{ t('common.no_data') }}</div>
            </div>
          </div>

          <div class="overview-item overview-item-wide">
            <div class="overview-icon" style="background: linear-gradient(135deg, rgba(232,196,196,0.2), rgba(247,184,168,0.12));">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#C88D7A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 12h4l3-8 4 16 3-8h4"></path>
              </svg>
            </div>
            <div class="overview-info">
              <div class="overview-label">{{ t('home.overview_msg') }}</div>
              <div v-if="messageCount > 0" class="overview-value">{{ messageCount }}</div>
              <div v-else class="overview-value overview-empty">{{ t('common.no_data') }}</div>
            </div>
          </div>
        </div>

        <!-- 底部 footer -->
        <div class="home-footer">
          <span>{{ t('home.footer_copyright') }}</span>
          <span class="footer-sep">·</span>
          <span>{{ t('home.footer_version') }}</span>
        </div>
      </div>
    `,
    setup() {
      function t(key, params) {
        return window.I18N ? window.I18N.t(key, params) : key
      }

      // 最近 60 秒内收到的消息时间戳列表（仅保留时间戳）
      const recentMessages = Vue.ref([])
      const messageCount = Vue.computed(() => recentMessages.value.length)

      // 把一条消息加入最近 60 秒列表（消息对象里的 id 是 Date.now() 毫秒时间戳）
      function pushRecentMessage(msg) {
        if (!msg) return
        const ts = (msg.id && Number.isFinite(msg.id)) ? msg.id : Date.now()
        recentMessages.value.push(ts)
        _cleanupOldMessages()
      }
      function _cleanupOldMessages() {
        const cutoff = Date.now() - 60 * 1000
        while (recentMessages.value.length && recentMessages.value[0] < cutoff) {
          recentMessages.value.shift()
        }
      }

      const isConnected = Vue.ref(false)
      const currentTime = Vue.ref('')
      const router = VueRouter.useRouter()
      let ws = null
      let timer = null

      // 弹窗状态
      const showDetailModal = Vue.ref(false)
      const activeModule = Vue.ref(null)

      // 首页门禁远程控制状态
      const isSendingDoor = Vue.ref(false)
      const doorControlMessage = Vue.ref('')
      const doorControlSuccess = Vue.ref(true)
      let doorMsgTimer = null

      // 空调本地状态
      const acTargetTemp = Vue.ref(26)
      const acModeIndex = Vue.ref(0)

      // 开门记录（用 ref，不是 computed）
      const doorRecords = Vue.ref([])

      // 模块运行状态（reactive）
      const moduleStates = Vue.reactive({
        tempHumidity: { online: false, latestData: null, trendBars: 4 },
        gas: { online: false, latestData: null, trendBars: 2 },
        light: { online: false, latestData: null, trendBars: 5 },
        door: { online: false, latestData: null },
        ac: { online: false, latestData: null }
      })

      // 空调开关状态（基于命令发送维护，不依赖硬件上报的 power 字段）
      const acPowerState = Vue.ref(false)

      const commonIconBgWarm = 'linear-gradient(145deg, rgba(232,196,196,0.28), rgba(247,184,168,0.28))'
      const commonIconBgCool = 'linear-gradient(145deg, rgba(177,181,224,0.3), rgba(196,196,232,0.28))'

      // 模块定义 - 用 computed 使属性随语言变化
      const tempHumidityModule = Vue.computed(() => ({
        id: 'temp-humidity',
        name: t('mod.temp_humidity'),
        path: '/device/temp-humidity',
        online: moduleStates.tempHumidity.online,
        latestData: moduleStates.tempHumidity.latestData,
        displayValue: moduleStates.tempHumidity.latestData ? `${moduleStates.tempHumidity.latestData.temperature}°C / ${moduleStates.tempHumidity.latestData.humidity}%` : t('common.no_data'),
        trendBars: moduleStates.tempHumidity.trendBars,
        iconBg: commonIconBgWarm,
        icon: '<svg viewBox="0 0 48 48" width="44" height="44"><defs><linearGradient id="hp1" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#E8C4C4"></stop><stop offset="100%" stop-color="#F7B8A8"></stop></linearGradient></defs><circle cx="24" cy="24" r="20" fill="url(#hp1)" fill-opacity="0.2" stroke="url(#hp1)" stroke-width="2"></circle><path d="M24 14v20" stroke="url(#hp1)" stroke-width="3" stroke-linecap="round"></path><circle cx="24" cy="38" r="5" fill="url(#hp1)" fill-opacity="0.4" stroke="url(#hp1)" stroke-width="2"></circle></svg>'
      }))

      const gasModule = Vue.computed(() => ({
        id: 'gas',
        name: t('mod.gas'),
        path: '/device/gas',
        online: moduleStates.gas.online,
        latestData: moduleStates.gas.latestData,
        displayValue: moduleStates.gas.latestData ? t('home.gas_ppm', { v: moduleStates.gas.latestData.value }) : t('common.no_data'),
        trendBars: moduleStates.gas.trendBars,
        iconBg: commonIconBgWarm,
        icon: '<svg viewBox="0 0 48 48" width="44" height="44"><defs><linearGradient id="hp2" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#E8C4C4"></stop><stop offset="100%" stop-color="#F7B8A8"></stop></linearGradient></defs><circle cx="24" cy="24" r="20" fill="url(#hp2)" fill-opacity="0.2" stroke="url(#hp2)" stroke-width="2"></circle><path d="M18 30c2-4 10-4 12 0" fill="none" stroke="url(#hp2)" stroke-width="2"></path><path d="M20 24c1-2 7-2 8 0" fill="none" stroke="url(#hp2)" stroke-width="2"></path><circle cx="24" cy="16" r="2" fill="url(#hp2)"></circle></svg>'
      }))

      const lightModule = Vue.computed(() => ({
        id: 'light',
        name: t('mod.light'),
        path: '/device/light',
        online: moduleStates.light.online,
        latestData: moduleStates.light.latestData,
        displayValue: moduleStates.light.latestData ? t(moduleStates.light.latestData.value === 1 ? 'home.light_on' : 'home.light_off') : t('common.no_data'),
        trendBars: moduleStates.light.trendBars,
        iconBg: commonIconBgWarm,
        icon: '<svg viewBox="0 0 48 48" width="44" height="44"><defs><linearGradient id="hp3" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#E8C4C4"></stop><stop offset="100%" stop-color="#F7B8A8"></stop></linearGradient></defs><circle cx="24" cy="24" r="20" fill="url(#hp3)" fill-opacity="0.2" stroke="url(#hp3)" stroke-width="2"></circle><circle cx="24" cy="22" r="8" fill="url(#hp3)" fill-opacity="0.3" stroke="url(#hp3)" stroke-width="2"></circle><line x1="24" y1="32" x2="24" y2="36" stroke="url(#hp3)" stroke-width="2"></line></svg>'
      }))

      const doorModule = Vue.computed(() => ({
        id: 'door',
        name: t('mod.door'),
        path: '/device/door',
        online: moduleStates.door.online,
        latestData: moduleStates.door.latestData,
        displayValue: moduleStates.door.latestData ? t(moduleStates.door.latestData.value === 'open' || moduleStates.door.latestData.value === 'OPEN' ? 'home.door_open' : 'home.door_locked') : t('common.no_data'),
        iconBg: commonIconBgCool,
        icon: '<svg viewBox="0 0 48 48" width="44" height="44"><defs><linearGradient id="hp4" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#B1B5E0"></stop><stop offset="100%" stop-color="#C4C4E8"></stop></linearGradient></defs><circle cx="24" cy="24" r="20" fill="url(#hp4)" fill-opacity="0.2" stroke="url(#hp4)" stroke-width="2"></circle><rect x="18" y="14" width="12" height="22" rx="1" fill="url(#hp4)" fill-opacity="0.3" stroke="url(#hp4)" stroke-width="2"></rect><circle cx="27" cy="26" r="1.5" fill="url(#hp4)"></circle></svg>'
      }))

      const acModule = Vue.computed(() => ({
        id: 'ac',
        name: t('mod.ac'),
        path: '/device/ac',
        online: moduleStates.ac.online,
        latestData: moduleStates.ac.latestData,
        displayValue: moduleStates.ac.latestData ? t('home.ac_mode_temp', { m: t('mod.ac_cool'), t: acTargetTemp.value }) : t('common.no_data'),
        iconBg: commonIconBgCool,
        icon: '<svg viewBox="0 0 48 48" width="44" height="44"><defs><linearGradient id="hp5" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#B1B5E0"></stop><stop offset="100%" stop-color="#C4C4E8"></stop></linearGradient></defs><circle cx="24" cy="24" r="20" fill="url(#hp5)" fill-opacity="0.2" stroke="url(#hp5)" stroke-width="2"></circle><rect x="12" y="16" width="24" height="10" rx="2" fill="url(#hp5)" fill-opacity="0.3" stroke="url(#hp5)" stroke-width="2"></rect><line x1="15" y1="21" x2="33" y2="21" stroke="url(#hp5)" stroke-width="1.5"></line></svg>'
      }))

      // 计算属性
      const summaryModules = Vue.computed(() => [tempHumidityModule.value, gasModule.value, lightModule.value])

      // 门禁状态
      const doorLockState = Vue.computed(() => {
        if (!moduleStates.door.latestData || !moduleStates.door.latestData.payload) return t('home.door_locked')
        try {
          const payload = typeof moduleStates.door.latestData.payload === 'string'
            ? JSON.parse(moduleStates.door.latestData.payload)
            : moduleStates.door.latestData.payload
          if (payload.type !== undefined) return payload.type === 'open' ? t('home.door_unlocked') : payload.type === 'close' ? t('home.door_locked') : t('common.unknown')
          return payload.lockState || payload.state || t('home.door_locked')
        } catch (e) {
          return t('home.door_locked')
        }
      })

      const doorMethod = Vue.computed(() => {
        if (!moduleStates.door.latestData || !moduleStates.door.latestData.payload) return '---'
        try {
          const payload = typeof moduleStates.door.latestData.payload === 'string'
            ? JSON.parse(moduleStates.door.latestData.payload)
            : moduleStates.door.latestData.payload
          if (payload.terminal !== undefined) return payload.terminal
          return payload.method || payload.user || t('home.door_method_password')
        } catch (e) {
          return '---'
        }
      })

      // 空调状态（基于命令发送维护的本地状态）
      const acPower = Vue.computed(() => {
        return acPowerState.value ? t('home.ac_power_on') : t('home.ac_power_off')
      })

      const acModes = Vue.computed(() => [t('mod.ac_cool'), t('mod.ac_heat'), t('mod.ac_dry'), t('mod.ac_fan'), t('mod.ac_auto')])
      const acModeText = Vue.computed(() => acModes.value[acModeIndex.value])

      // 总在线设备数
      const onlineCount = Vue.computed(() => {
        const all = [tempHumidityModule.value, gasModule.value, lightModule.value, doorModule.value, acModule.value]
        return all.filter(m => m.online).length
      })

      // 当前室温：从温湿度传感器模块的真实数据读取，没有数据不显示假数据
      const acCurrentTemp = Vue.computed(() => {
        if (!moduleStates.tempHumidity.latestData || !moduleStates.tempHumidity.latestData.payload) return '--'
        try {
          const payload = typeof moduleStates.tempHumidity.latestData.payload === 'string'
            ? JSON.parse(moduleStates.tempHumidity.latestData.payload)
            : moduleStates.tempHumidity.latestData.payload
          const temp = payload.temperature
            || payload.temp
            || payload.Temp
            || payload.Temperature
            || payload.T
            || null
          if (temp === null || temp === undefined || temp === '') return '--'
          return temp
        } catch (e) {
          return '--'
        }
      })

      // 辅助函数
      function formatTime(date) {
        const h = String(date.getHours()).padStart(2, '0')
        const m = String(date.getMinutes()).padStart(2, '0')
        return `${h}:${m}`
      }

      // 通用数据解析 - 更新 moduleStates 中的 latestData
      function parseModuleData(mod, payload) {
        let data = null
        try {
          data = typeof payload === 'string' ? JSON.parse(payload) : payload
        } catch (e) { return }
        if (!data) return

        const stateKey = mod === tempHumidityModule.value ? 'tempHumidity'
          : mod === gasModule.value ? 'gas'
          : mod === lightModule.value ? 'light'
          : mod === doorModule.value ? 'door'
          : mod === acModule.value ? 'ac' : null
        if (!stateKey || !moduleStates[stateKey]) return

        // 动态趋势条
        if (moduleStates[stateKey].trendBars !== undefined) {
          moduleStates[stateKey].trendBars = 2 + Math.floor(Math.random() * 6)
        }

        const getVal = (key) => data[key] !== undefined ? data[key] : null

        // 解析后更新 latestData 中的有效字段
        const newLatest = { payload, value: null }
        switch (mod.id) {
          case 'temp-humidity': {
            const temp = getVal('temperature') || getVal('temp') || getVal('Temp') || getVal('Temperature')
            const hum = getVal('humidity') || getVal('hum') || getVal('humi') || getVal('Humidity') || getVal('Hum') || getVal('Humi')
            newLatest.temperature = temp
            newLatest.humidity = hum
            newLatest.value = temp !== null || hum !== null
            break
          }
          case 'gas': {
            const conc = getVal('concentration') || getVal('Conc') || getVal('CONCENTRATION') || getVal('gas')
            const alarm = getVal('alarm') || getVal('level')
            const isAlarm = alarm === true || alarm === 1 || alarm === '1' || alarm === 'true' || alarm === 'WARN' || alarm === 'ALARM'
            newLatest.value = conc !== null ? conc : (isAlarm ? t('home.gas_alarm') : t('home.gas_normal'))
            newLatest.concentration = conc
            newLatest.alarm = isAlarm
            break
          }
          case 'light': {
            const lux = getVal('lux') || getVal('Lux') || getVal('brightness') || getVal('state')
            const stateVal = getVal('state')
            newLatest.value = (stateVal !== null) ? (stateVal === 'ON' || stateVal === 1 || stateVal === true ? 1 : 0) : lux
            break
          }
          case 'door': {
            const state = getVal('lockState') || getVal('state') || getVal('doorState')
            const type = getVal('type')
            const method = getVal('method') || getVal('user') || getVal('terminal')
            if (type !== undefined) newLatest.value = type === 'open' ? 'open' : 'close'
            else if (state !== null) newLatest.value = state
            newLatest.method = method
            break
          }
          case 'ac': {
            const power = getVal('power') || getVal('Power') || getVal('POWER')
            const mode = getVal('mode') || getVal('Mode') || getVal('MODE')
            newLatest.power = power
            newLatest.mode = mode
            newLatest.value = power || mode
            break
          }
        }
        moduleStates[stateKey].latestData = newLatest
      }

      // 初始化开门记录 - 等待 MQTT 消息传入
      function initDoorRecords() {
        doorRecords.value = []
      }

      // 从 MQTT 消息解析开门记录
      function addDoorRecordFromMessage(data) {
        let payload = null
        try {
          payload = typeof data.payload === 'string' ? JSON.parse(data.payload) : data.payload
        } catch (e) {
          return
        }
        if (!payload) return

        // 判断：纯控制命令（只有 cmd/value，没有 terminal/uid/user/method/type 等实际信息）
        // 不加入开门记录，避免把自己发的命令当成开门事件
        const keys = Object.keys(payload)
        const hasRealDeviceData = keys.some(k =>
          ['terminal', 'uid', 'user', 'staffName', 'method', 'lockMethod',
           'lockState', 'state', 'type', 'lock_id', 'cardNo', 'timestamp'].includes(k)
        )
        const isPureControlCmd = payload.cmd !== undefined && !hasRealDeviceData
        if (isPureControlCmd) return

        const now = new Date()
        // 支持多种真实设备上报格式：
        // 1. 硬件主动上报: { time, type, terminal, uid, ... }（class/iot26/checkin 主题）
        //    示例：{"time":"08:55:01","type":"open","terminal":"NFC","uid":"0200A4040007D276000085010100"}
        // 2. 老格式: { method, user, ... }
        let method = t('common.unknown')
        let user = t('home.door_device')

        // terminal/method/lockMethod 字段（NFC / 密码 / 指纹 等）
        if (payload.terminal !== undefined) {
          method = payload.terminal
        } else if (payload.method !== undefined) {
          method = payload.method
        } else if (payload.lockMethod !== undefined) {
          method = payload.lockMethod
        }

        // user 字段: uid（完整展示，如 NFC UID） -> user -> staffName -> 设备
        if (payload.uid !== undefined) {
          const uidStr = String(payload.uid)
          if (uidStr.length > 16) {
            user = uidStr.substring(0, 10) + '…' + uidStr.substring(uidStr.length - 4)
          } else {
            user = uidStr
          }
        } else if (payload.user !== undefined) {
          user = payload.user
        } else if (payload.staffName !== undefined) {
          user = payload.staffName
        }

        // 如果有 type（open/close），补充到 method 中
        if (payload.type !== undefined) {
          const typeMap = { 'open': t('home.door_open_short'), 'close': t('home.door_close_short') }
          method = method + ' · ' + (typeMap[payload.type] || payload.type)
        }

        const record = {
          time: payload.time || formatTime(now),
          method: method,
          user: user
        }
        doorRecords.value.unshift(record)
        if (doorRecords.value.length > 5) {
          doorRecords.value.pop()
        }
      }

      // 弹窗控制
      function openDetailModal(mod) {
        activeModule.value = mod
        showDetailModal.value = true
      }

      function closeDetailModal() {
        showDetailModal.value = false
        activeModule.value = null
      }

      // 格式化模块数据更新时间
      function formatModuleTime(data) {
        if (!data) return '---'
        if (data.time) return data.time
        if (data.timestamp) {
          const t = new Date(data.timestamp)
          return `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}:${String(t.getSeconds()).padStart(2, '0')}`
        }
        const now = new Date()
        return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
      }

      // 格式化 JSON 输出
      function formatJson(payload) {
        if (!payload) return t('common.no_data')
        try {
          const obj = typeof payload === 'string' ? JSON.parse(payload) : payload
          return JSON.stringify(obj, null, 2)
        } catch (e) {
          return String(payload)
        }
      }

      // 交互函数
      function goToModule(path) {
        router.push(path)
      }

      async function doOpenDoor() {
        if (isSendingDoor.value) return
        if (!ws || ws.readyState !== WebSocket.OPEN) {
          doorControlMessage.value = t('home.door_ws_not_connected')
          doorControlSuccess.value = false
          if (doorMsgTimer) clearTimeout(doorMsgTimer)
          doorMsgTimer = setTimeout(() => { doorControlMessage.value = '' }, 3000)
          return
        }

        isSendingDoor.value = true
        doorControlMessage.value = t('home.door_sending')
        doorControlSuccess.value = null
        moduleStates.door.latestData = { payload: JSON.stringify({ type: 'pending' }), value: 'open' }

        try {
          // 🔐 使用加密通道发送门禁控制命令
          await window.sendSecuredMessage(ws, { type: 'door-control', cmd: 'open' })
        } catch (e) {
          doorControlMessage.value = t('home.door_send_failed') + ': ' + e.message
          doorControlSuccess.value = false
          isSendingDoor.value = false
          return
        }

        if (doorMsgTimer) clearTimeout(doorMsgTimer)
        doorMsgTimer = setTimeout(() => {
          doorControlMessage.value = t('home.door_timeout')
          doorControlSuccess.value = false
          isSendingDoor.value = false
          setTimeout(() => { doorControlMessage.value = '' }, 3000)
        }, 10000)
      }

      function adjustTemp(delta) {
        let newTemp = acTargetTemp.value + delta
        if (newTemp < 16) newTemp = 16
        if (newTemp > 30) newTemp = 30
        acTargetTemp.value = newTemp
      }

      function switchAcMode() {
        acModeIndex.value = (acModeIndex.value + 1) % acModes.value.length
      }

      function updateTime() {
        const now = new Date()
        const h = String(now.getHours()).padStart(2, '0')
        const m = String(now.getMinutes()).padStart(2, '0')
        const s = String(now.getSeconds()).padStart(2, '0')
        currentTime.value = `${h}:${m}:${s}`
        // 顺带清理超过 60 秒的实时消息计数
        _cleanupOldMessages()
      }

      function initWebSocket() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
        ws = new WebSocket(protocol + '//' + window.location.host)

        ws.onopen = () => {
          isConnected.value = true
        }

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data)
            const allModules = [tempHumidityModule.value, gasModule.value, lightModule.value, doorModule.value, acModule.value]
            const keyMap = { 'temp-humidity': 'tempHumidity', 'gas': 'gas', 'light': 'light', 'door': 'door', 'ac': 'ac' }
            if (data.type === 'history') {
              const now = Date.now()
              for (let i = 0; i < data.data.length; i++) {
                const msg = data.data[i]
                const ts = (msg.id && Number.isFinite(msg.id)) ? msg.id : now
                if (now - ts < 60 * 1000) {
                  pushRecentMessage(msg)
                }
              }
              const byModule = {}
              for (let i = data.data.length - 1; i >= 0; i--) {
                const msg = data.data[i]
                if (msg.module && !byModule[msg.module]) {
                  byModule[msg.module] = msg
                }
              }
              allModules.forEach((m) => {
                if (byModule[m.id]) {
                  const sk = keyMap[m.id]
                  if (sk && moduleStates[sk]) moduleStates[sk].online = true
                  parseModuleData(m, byModule[m.id].payload)
                  if (m.id === 'door') {
                    for (let j = 0; j < data.data.length; j++) {
                      if (data.data[j].module === 'door') {
                        addDoorRecordFromMessage(data.data[j])
                      }
                    }
                  }
                }
              })
            } else if (data.type === 'new') {
              pushRecentMessage(data.data)
              if (data.data && data.data.module) {
                const mod = allModules.find(m => m.id === data.data.module)
                if (mod) {
                  const sk = keyMap[mod.id]
                  if (sk && moduleStates[sk]) moduleStates[sk].online = true
                  parseModuleData(mod, data.data.payload)
                  if (data.data.module === 'door') {
                    addDoorRecordFromMessage(data.data)
                  }
                }
              }
            } else if (data.type === 'status') {
              if (data.data) {
                allModules.forEach((m) => {
                  if (data.data[m.id] && data.data[m.id].online !== undefined) {
                    const sk = keyMap[m.id]
                    if (sk && moduleStates[sk]) moduleStates[sk].online = data.data[m.id].online
                  }
                })
              }
            } else if (data.type === 'state-change') {
              // 空调开关状态变更（来自语音控制或 AcModule 页面）
              if (data.data && data.data.ac && data.data.ac.on !== undefined) {
                acPowerState.value = data.data.ac.on
                console.log('[首页] 空调状态更新:', data.data.ac.on ? '开' : '关')
              }
            } else if (data.type === 'cleared') {
              recentMessages.value = []
              Object.keys(moduleStates).forEach(k => {
                moduleStates[k].latestData = null
                if (moduleStates[k].trendBars !== undefined) moduleStates[k].trendBars = 2
              })
            } else if (data.type === 'door-control-result') {
              isSendingDoor.value = false
              if (data.success) {
                doorControlMessage.value = t('home.door_success')
                doorControlSuccess.value = true
                moduleStates.door.latestData = { payload: JSON.stringify({ type: 'open' }), value: 'open' }
              } else {
                doorControlMessage.value = data.message || t('home.door_send_failed')
                doorControlSuccess.value = false
              }
              if (doorMsgTimer) clearTimeout(doorMsgTimer)
              doorMsgTimer = setTimeout(() => { doorControlMessage.value = '' }, 3000)
            }
          } catch (e) {
            console.error('HomePage WebSocket message parse failed:', e)
          }
        }

        ws.onclose = () => {
          isConnected.value = false
          setTimeout(initWebSocket, 3000)
        }

        ws.onerror = () => {
          isConnected.value = false
        }
      }

      Vue.onMounted(() => {
        updateTime()
        timer = setInterval(updateTime, 1000)
        initDoorRecords()
        initWebSocket()
      })

      Vue.onBeforeUnmount(() => {
        if (ws) {
          ws.close()
          ws = null
        }
        if (timer) {
          clearInterval(timer)
        }
      })

      return {
        t,
        messageCount,
        isConnected,
        currentTime,
        summaryModules,
        doorModule,
        acModule,
        doorLockState,
        doorMethod,
        doorRecords,
        acPower,
        acModeText,
        acCurrentTemp,
        onlineCount,
        acTargetTemp,
        showDetailModal,
        activeModule,
        openDetailModal,
        closeDetailModal,
        formatModuleTime,
        formatJson,
        goToModule,
        doOpenDoor,
        isSendingDoor,
        doorControlMessage,
        doorControlSuccess,
        adjustTemp,
        switchAcMode
      }
    }
  }

  window.HomePage = HomePage
})()
