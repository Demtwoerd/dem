(function() {
  const HomePage = {
    template: `
      <div class="home-page">
        <div class="hero-section">
          <div class="hero-card">
            <div class="hero-content">
              <div class="icon-wrapper">
                <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="heroGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#B1B5E0"></stop>
                      <stop offset="100%" stop-color="#F7B8A8"></stop>
                    </linearGradient>
                  </defs>
                  <circle cx="32" cy="32" r="28" fill="url(#heroGrad)" fill-opacity="0.15" stroke="url(#heroGrad)" stroke-width="2.5"></circle>
                  <path d="M20 28c0-3 2-5 5-5h14c3 0 5 2 5 5v6c0 3-2 5-5 5H30l-6 5v-5h-4c-3 0-5-2-5-5v-6z" fill="url(#heroGrad)" fill-opacity="0.3" stroke="url(#heroGrad)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></path>
                  <circle cx="26" cy="31" r="2.5" fill="url(#heroGrad)"></circle>
                  <circle cx="32" cy="31" r="2.5" fill="url(#heroGrad)"></circle>
                  <circle cx="38" cy="31" r="2.5" fill="url(#heroGrad)"></circle>
                </svg>
              </div>
              <h2>OpenHarmony 家居设备控制系统</h2>
              <p class="description">基于 OpenHarmony 操作系统，实时监控与管理家居设备数据</p>
            </div>
          </div>
        </div>

        <div class="stats-row">
          <div class="stat-card clickable" @click="goToDevice">
            <div class="stat-content">
              <div class="stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <rect x="4" y="4" width="16" height="16" rx="2" stroke-linecap="round"></rect>
                  <path d="M9 9h6v6H9z" stroke-linecap="round" stroke-linejoin="round"></path>
                </svg>
              </div>
              <div class="stat-info">
                <div class="stat-number">5</div>
                <div class="stat-label">功能模块</div>
              </div>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-content">
              <div class="stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <path d="M12 7v5l3 3" stroke-linecap="round" stroke-linejoin="round"></path>
                </svg>
              </div>
              <div class="stat-info">
                <div class="stat-number">{{ messageCount }}</div>
                <div class="stat-label">已接收消息</div>
              </div>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-content">
              <div class="stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="4" stroke-linecap="round"></circle>
                  <path d="M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4" stroke-linecap="round"></path>
                </svg>
              </div>
              <div class="stat-info">
                <div class="stat-number">{{ isConnected ? '在线' : '离线' }}</div>
                <div class="stat-label">系统状态</div>
              </div>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-content">
              <div class="stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <path d="M12 7v5l3 3" stroke-linecap="round" stroke-linejoin="round"></path>
                </svg>
              </div>
              <div class="stat-info">
                <div class="stat-number">{{ currentTime }}</div>
                <div class="stat-label">当前时间</div>
              </div>
            </div>
          </div>
        </div>

        <div class="main-entry">
          <div class="entry-card" @click="goToDevice">
            <div class="entry-left">
              <div class="entry-icon">
                <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="entryGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#B1B5E0"></stop>
                      <stop offset="100%" stop-color="#F7B8A8"></stop>
                    </linearGradient>
                  </defs>
                  <circle cx="32" cy="32" r="28" fill="url(#entryGrad)" fill-opacity="0.2" stroke="url(#entryGrad)" stroke-width="2.5"></circle>
                  <rect x="16" y="18" width="14" height="28" rx="2" fill="url(#entryGrad)" fill-opacity="0.3" stroke="url(#entryGrad)" stroke-width="2"></rect>
                  <rect x="34" y="18" width="14" height="28" rx="2" fill="url(#entryGrad)" fill-opacity="0.3" stroke="url(#entryGrad)" stroke-width="2"></rect>
                  <circle cx="23" cy="32" r="2" fill="url(#entryGrad)"></circle>
                  <circle cx="41" cy="32" r="2" fill="url(#entryGrad)"></circle>
                </svg>
              </div>
              <div class="entry-content">
                <h3>设备控制中心</h3>
                <p>管理所有设备模块：温湿度传感器、可燃气体检测、智能感应灯、门禁控制、智能空调</p>
              </div>
            </div>
            <button class="entry-btn">
              立即进入
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M9 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round"></path>
              </svg>
            </button>
          </div>
        </div>

        <div class="connection-status">
          <div class="status-card">
            <div class="status-header">
              <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="statusGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#B1B5E0"></stop>
                    <stop offset="100%" stop-color="#F7B8A8"></stop>
                  </linearGradient>
                </defs>
                <circle cx="24" cy="24" r="20" fill="url(#statusGrad)" fill-opacity="0.15" stroke="url(#statusGrad)" stroke-width="2"></circle>
                <path d="M18 22h12M18 26h8M18 30h10" stroke="url(#statusGrad)" stroke-width="2.5" stroke-linecap="round"></path>
              </svg>
              <span>连接状态</span>
            </div>
            <div class="status-body">
              <span :class="['status-tag', isConnected ? 'connected' : 'disconnected']">
                {{ isConnected ? '已连接' : '未连接' }}
              </span>
              <p class="status-detail">WebSocket Server: {{ wsUrl }}</p>
            </div>
          </div>
        </div>
      </div>
    `,
    setup() {
      const messageCount = Vue.ref(0)
      const isConnected = Vue.ref(false)
      const currentTime = Vue.ref('')
      const wsUrl = Vue.ref(window.location.host)
      const router = VueRouter.useRouter()
      let ws = null
      let timer = null

      function goToDevice() {
        router.push('/device')
      }

      function updateTime() {
        const now = new Date()
        const h = String(now.getHours()).padStart(2, '0')
        const m = String(now.getMinutes()).padStart(2, '0')
        const s = String(now.getSeconds()).padStart(2, '0')
        currentTime.value = `${h}:${m}:${s}`
      }

      function initWebSocket() {
        ws = new WebSocket('ws://' + window.location.host)

        ws.onopen = () => {
          isConnected.value = true
        }

        ws.onmessage = (event) => {
          const data = JSON.parse(event.data)
          if (data.type === 'history') {
            messageCount.value = data.data.length
          } else if (data.type === 'new') {
            messageCount.value++
          } else if (data.type === 'cleared') {
            messageCount.value = 0
          }
        }

        ws.onclose = () => {
          isConnected.value = false
        }

        ws.onerror = () => {
          isConnected.value = false
        }
      }

      Vue.onMounted(() => {
        updateTime()
        timer = setInterval(updateTime, 1000)
        initWebSocket()
      })

      Vue.onUnmounted(() => {
        if (ws) {
          ws.close()
        }
        if (timer) {
          clearInterval(timer)
        }
      })

      return {
        messageCount,
        isConnected,
        currentTime,
        wsUrl,
        goToDevice
      }
    }
  }

  window.HomePage = HomePage
})()
