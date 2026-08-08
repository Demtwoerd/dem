﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿(function() {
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
                <button class="action-btn primary-btn" style="height: 44px; line-height: 1;" @click.stop="doOpenDoor" :disabled="isSendingDoor">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink: 0;">
                    <path d="M12 2l0 20M2 12l20 0" stroke-linecap="round"></path>
                  </svg>
                  <span style="line-height: 1; display: flex; align-items: center;">{{ isSendingDoor ? t('home.door_sending_btn') : t('home.door_open_btn') }}</span>
                </button>
                <button class="action-btn secondary-btn" style="height: 44px; line-height: 1;" @click.stop="goToModule('/device/door')">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0;">
                    <line x1="8" y1="6" x2="21" y2="6"></line>
                    <line x1="8" y1="12" x2="21" y2="12"></line>
                    <line x1="8" y1="18" x2="21" y2="18"></line>
                    <line x1="3" y1="6" x2="3.01" y2="6"></line>
                    <line x1="3" y1="12" x2="3.01" y2="12"></line>
                    <line x1="3" y1="18" x2="3.01" y2="18"></line>
                  </svg>
                  <span style="line-height: 1; display: flex; align-items: center;">{{ t('home.door_view_all') }}</span>
                </button>
              </div>
              <!-- 正在发送中：发送图标 + 浅紫底 -->
              <div v-if="doorControlMessage && doorControlSuccess === null" style="margin-top:10px; padding:12px 14px; border-radius:12px; font-size:13px; background:linear-gradient(135deg, rgba(177,181,224,0.18), rgba(196,196,232,0.12)); border:1px solid rgba(177,181,224,0.30); color:#4A4A6A; display:flex; align-items:flex-start; gap:10px;">
                <div class="icon-sending" style="width:28px; height:28px; border-radius:50%; background:linear-gradient(135deg, #8E94D2, #6A70B8); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M3.4 20.4l17.45-7.48a1 1 0 0 0 0-1.84L3.4 3.6a1 1 0 0 0-1.39 1.1L4 11l9 1-9 1-1.99 6.3a1 1 0 0 0 1.39 1.1z" fill="white"/>
                  </svg>
                </div>
                <div style="flex:1;">
                  <div style="font-weight:500; margin-bottom:4px;">{{ doorControlMessage }}</div>
                  <div style="font-size:12px; color:#6A6A8A; opacity:0.8;">{{ t('door.feedback_sent_open') }}</div>
                </div>
              </div>
              <!-- 成功：开锁成功图标 + 冷紫底 -->
              <div v-else-if="doorControlMessage && doorControlSuccess === true" style="margin-top:10px; padding:12px 14px; border-radius:12px; font-size:13px; background:linear-gradient(135deg, rgba(177,181,224,0.22), rgba(142,148,210,0.16)); border:1px solid rgba(142,148,210,0.38); color:#3A3F6A; display:flex; align-items:flex-start; gap:10px; box-shadow:0 2px 8px rgba(142,148,210,0.15);">
                <div class="icon-success" style="width:28px; height:28px; border-radius:50%; background:linear-gradient(135deg, #6A70B8, #8E94D2); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" fill="white"/>
                  </svg>
                </div>
                <div style="flex:1;">
                  <div style="font-weight:600; margin-bottom:4px;">{{ doorControlMessage }}</div>
                  <div style="font-size:12px; color:#5A5A7A; opacity:0.9;">{{ t('door.feedback_success_open') }}</div>
                </div>
              </div>
              <!-- 设备离线：设备离线图标 + 暖红底 -->
              <div v-else-if="doorControlMessage && doorControlSuccess === false && doorErrorType === 'device_offline'" style="margin-top:10px; padding:12px 14px; border-radius:12px; font-size:13px; background:linear-gradient(135deg, rgba(247,184,168,0.20), rgba(232,196,196,0.14)); border:1px solid rgba(232,196,196,0.42); color:#7A4A3A; display:flex; align-items:flex-start; gap:10px;">
                <div class="icon-disconnect" style="width:28px; height:28px; border-radius:50%; background:linear-gradient(135deg, #E8A594, #D4826E); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" fill="white" opacity="0.3"/>
                    <circle cx="12" cy="12" r="9" stroke="white" stroke-width="1.5" fill="none"/>
                    <line x1="5" y1="5" x2="19" y2="19" stroke="white" stroke-width="2" stroke-linecap="round"/>
                  </svg>
                </div>
                <div style="flex:1;">
                  <div style="font-weight:600; margin-bottom:4px;">{{ doorControlMessage }}</div>
                  <div style="font-size:12px; color:#7A5A4A; opacity:0.9; margin-bottom:6px;">{{ t('door.feedback_device_offline_hint') }}</div>
                  <button @click.stop="goToModule('/device/door')" style="font-size:12px; color:#8E5A4A; background:rgba(255,255,255,0.5); border:1px solid rgba(201,122,90,0.4); border-radius:8px; padding:4px 10px; cursor:pointer; font-weight:500;">
                    {{ t('home.door_view_all') }} →
                  </button>
                </div>
              </div>
              <!-- WebSocket未连接：网络断开图标 + 浅蓝底 -->
              <div v-else-if="doorControlMessage && doorControlSuccess === false && doorErrorType === 'ws_offline'" style="margin-top:10px; padding:12px 14px; border-radius:12px; font-size:13px; background:linear-gradient(135deg, rgba(177,181,224,0.20), rgba(196,196,232,0.14)); border:1px solid rgba(142,148,210,0.42); color:#4A4A7A; display:flex; align-items:flex-start; gap:10px;">
                <div class="icon-disconnect" style="width:28px; height:28px; border-radius:50%; background:linear-gradient(135deg, #8E94D2, #6A70B8); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 3C7.79 3 3.99 4.67 1.2 7.33L3.34 9.47C5.69 7.23 8.69 6 12 6s6.31 1.23 8.66 3.47L22.8 7.33C20.01 4.67 16.21 3 12 3z" fill="white" opacity="0.9"/>
                    <path d="M12 7C9.18 7 6.6 8.12 4.77 9.93L6.91 12.07C8.38 10.62 10.09 9.75 12 9.75s3.62.87 5.09 2.32l2.14-2.14C17.4 8.12 14.82 7 12 7z" fill="white"/>
                    <path d="M12 11c-1.78 0-3.38.72-4.55 1.88l2.12 2.12c.56-.56 1.33-.9 2.15-.9s1.59.34 2.15.9l2.12-2.12C15.38 11.72 13.78 11 12 11z" fill="white"/>
                    <circle cx="12" cy="16" r="2" fill="white"/>
                    <line x1="3" y1="3" x2="21" y2="21" stroke="white" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
                  </svg>
                </div>
                <div style="flex:1;">
                  <div style="font-weight:600; margin-bottom:4px;">{{ doorControlMessage }}</div>
                  <div style="font-size:12px; color:#5A5A7A; opacity:0.9;">{{ t('door.feedback_ws_offline_hint') }}</div>
                </div>
              </div>
              <!-- 其他失败/超时：时钟超时图标 + 暖橙浅底 -->
              <div v-else-if="doorControlMessage && doorControlSuccess === false" style="margin-top:10px; padding:12px 14px; border-radius:12px; font-size:13px; background:linear-gradient(135deg, rgba(247,184,168,0.20), rgba(232,196,196,0.14)); border:1px solid rgba(232,196,196,0.42); color:#7A4A3A; display:flex; align-items:flex-start; gap:10px;">
                <div class="icon-clock" style="width:28px; height:28px; border-radius:50%; background:linear-gradient(135deg, #E8A594, #D4826E); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" fill="white"/>
                  </svg>
                </div>
                <div style="flex:1;">
                  <div style="font-weight:500; margin-bottom:4px;">{{ doorControlMessage }}</div>
                  <div v-if="doorErrorType === 'timeout'" style="font-size:12px; color:#7A5A4A; opacity:0.9;">{{ t('door.feedback_timeout') }}</div>
                  <div v-else style="font-size:12px; color:#7A5A4A; opacity:0.9;">{{ t('door.feedback_fail') }}</div>
                </div>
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

      const recentMessages = Vue.ref([])
      const messageCount = Vue.computed(() => recentMessages.value.length)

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
      let timer = null
      let messageHandler = null
      let stateUpdatedHandler = null

      const showDetailModal = Vue.ref(false)
      const activeModule = Vue.ref(null)

      const isSendingDoor = Vue.ref(false)
      const doorControlMessage = Vue.ref('')
      const doorControlSuccess = Vue.ref(true)
      const doorErrorType = Vue.ref('')
      let doorMsgTimer = null

      const acTargetTemp = Vue.ref(26)
      const acModeIndex = Vue.ref(0)

      const doorRecords = Vue.ref([])

      const moduleStates = Vue.reactive({
        tempHumidity: { online: false, latestData: null, trendBars: 4 },
        gas: { online: false, latestData: null, trendBars: 2 },
        light: { online: false, latestData: null, trendBars: 5 },
        door: { online: false, latestData: null },
        ac: { online: false, latestData: null }
      })

      const acPowerState = Vue.ref(false)

      const commonIconBgWarm = 'linear-gradient(145deg, rgba(232,196,196,0.28), rgba(247,184,168,0.28))'
      const commonIconBgCool = 'linear-gradient(145deg, rgba(177,181,224,0.3), rgba(196,196,232,0.28))'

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

      const summaryModules = Vue.computed(() => [tempHumidityModule.value, gasModule.value, lightModule.value])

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

      const acPower = Vue.computed(() => {
        return acPowerState.value ? t('home.ac_power_on') : t('home.ac_power_off')
      })

      const acModes = Vue.computed(() => [t('mod.ac_cool'), t('mod.ac_heat'), t('mod.ac_dry'), t('mod.ac_fan'), t('mod.ac_auto')])
      const acModeText = Vue.computed(() => acModes.value[acModeIndex.value])

      const onlineCount = Vue.computed(() => {
        const all = [tempHumidityModule.value, gasModule.value, lightModule.value, doorModule.value, acModule.value]
        return all.filter(m => m.online).length
      })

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

      function formatTime(date) {
        const h = String(date.getHours()).padStart(2, '0')
        const m = String(date.getMinutes()).padStart(2, '0')
        return `${h}:${m}`
      }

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

        if (moduleStates[stateKey].trendBars !== undefined) {
          moduleStates[stateKey].trendBars = 2 + Math.floor(Math.random() * 6)
        }

        const getVal = (key) => data[key] !== undefined ? data[key] : null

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

      function initDoorRecords() {
        doorRecords.value = []
      }

      function addDoorRecordFromMessage(data) {
        let payload = null
        try {
          payload = typeof data.payload === 'string' ? JSON.parse(data.payload) : data.payload
        } catch (e) {
          return
        }
        if (!payload) return

        const keys = Object.keys(payload)
        const hasRealDeviceData = keys.some(k =>
          ['terminal', 'uid', 'user', 'staffName', 'method', 'lockMethod',
           'lockState', 'state', 'type', 'lock_id', 'cardNo', 'timestamp'].includes(k)
        )
        const isPureControlCmd = payload.cmd !== undefined && !hasRealDeviceData
        if (isPureControlCmd) return

        const now = new Date()
        let method = t('common.unknown')
        let user = t('home.door_device')

        if (payload.terminal !== undefined) {
          method = payload.terminal
        } else if (payload.method !== undefined) {
          method = payload.method
        } else if (payload.lockMethod !== undefined) {
          method = payload.lockMethod
        }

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

      function openDetailModal(mod) {
        activeModule.value = mod
        showDetailModal.value = true
      }

      function closeDetailModal() {
        showDetailModal.value = false
        activeModule.value = null
      }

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

      function formatJson(payload) {
        if (!payload) return t('common.no_data')
        try {
          const obj = typeof payload === 'string' ? JSON.parse(payload) : payload
          return JSON.stringify(obj, null, 2)
        } catch (e) {
          return String(payload)
        }
      }

      function goToModule(path) {
        router.push(path)
      }

      async function doOpenDoor() {
        if (isSendingDoor.value) return
        doorErrorType.value = ''
        
        if (!window.webSocketService || !window.webSocketService.isOpen()) {
          doorErrorType.value = 'ws_offline'
          doorControlMessage.value = t('door.feedback_ws_offline')
          doorControlSuccess.value = false
          if (doorMsgTimer) clearTimeout(doorMsgTimer)
          doorMsgTimer = setTimeout(() => { 
            doorControlMessage.value = ''
            doorErrorType.value = ''
          }, 5000)
          return
        }

        if (!moduleStates.door.online) {
          doorErrorType.value = 'device_offline'
          doorControlMessage.value = t('door.feedback_device_offline')
          doorControlSuccess.value = false
          if (doorMsgTimer) clearTimeout(doorMsgTimer)
          doorMsgTimer = setTimeout(() => { 
            doorControlMessage.value = ''
            doorErrorType.value = ''
          }, 8000)
          return
        }

        isSendingDoor.value = true
        doorErrorType.value = ''
        doorControlMessage.value = t('door.feedback_sent_open')
        doorControlSuccess.value = null
        moduleStates.door.latestData = { payload: JSON.stringify({ type: 'pending' }), value: 'open' }

        try {
          await window.sendSecuredMessage(window.webSocketService.ws, { type: 'door-control', cmd: 'open' })
        } catch (e) {
          doorErrorType.value = ''
          doorControlMessage.value = t('door.feedback_fail') + ': ' + e.message
          doorControlSuccess.value = false
          isSendingDoor.value = false
          if (doorMsgTimer) clearTimeout(doorMsgTimer)
          doorMsgTimer = setTimeout(() => { 
            doorControlMessage.value = ''
            doorErrorType.value = ''
          }, 5000)
          return
        }

        if (doorMsgTimer) clearTimeout(doorMsgTimer)
        doorMsgTimer = setTimeout(() => {
          doorErrorType.value = 'timeout'
          doorControlMessage.value = t('door.feedback_timeout')
          doorControlSuccess.value = false
          isSendingDoor.value = false
          setTimeout(() => { 
            doorControlMessage.value = ''
            doorErrorType.value = ''
          }, 8000)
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
        _cleanupOldMessages()
      }

      function initWebSocket() {
        window.webSocketService.connect()
        isConnected.value = window.webSocketService.isOpen()

        messageHandler = (data) => {
          try {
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
              doorErrorType.value = ''
              if (data.success) {
                doorControlMessage.value = t('door.feedback_success_open')
                doorControlSuccess.value = true
                moduleStates.door.latestData = { payload: JSON.stringify({ type: 'open' }), value: 'open' }
              } else {
                doorControlMessage.value = data.message || t('door.feedback_fail')
                doorControlSuccess.value = false
              }
              if (doorMsgTimer) clearTimeout(doorMsgTimer)
              doorMsgTimer = setTimeout(() => { 
                doorControlMessage.value = ''
                doorErrorType.value = ''
              }, 5000)
            }
          } catch (e) {
            console.error('HomePage WebSocket message parse failed:', e)
          }
        }

        stateUpdatedHandler = (stateData) => {
          isConnected.value = window.webSocketService.isOpen()
        }

        window.webSocketService.on('message', messageHandler)
        window.webSocketService.on('state-updated', stateUpdatedHandler)
      }

      Vue.onMounted(() => {
        updateTime()
        timer = setInterval(updateTime, 1000)
        initDoorRecords()
        initWebSocket()
      })

      Vue.onBeforeUnmount(() => {
        if (messageHandler) {
          window.webSocketService.off('message', messageHandler)
          messageHandler = null
        }
        if (stateUpdatedHandler) {
          window.webSocketService.off('state-updated', stateUpdatedHandler)
          stateUpdatedHandler = null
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
        doorErrorType,
        adjustTemp,
        switchAcMode
      }
    }
  }

  window.HomePage = HomePage
})()
