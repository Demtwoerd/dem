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
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <path d="M9 12h6" stroke-linecap="round"></path>
                  <path d="M12 9v6" stroke-linecap="round"></path>
                </svg>
              </div>
              <div class="stat-info">
                <div class="stat-number">2</div>
                <div class="stat-label">功能模块</div>
              </div>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-content">
              <div class="stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <circle cx="12" cy="12" r="3" stroke-linecap="round"></circle>
                </svg>
              </div>
              <div class="stat-info">
                <div class="stat-number">1</div>
                <div class="stat-label">MQTT 主题</div>
              </div>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-content">
              <div class="stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="9" stroke-linecap="round"></circle>
                  <path d="M8 12h8" stroke-linecap="round"></path>
                  <path d="M8 9h8" stroke-linecap="round"></path>
                  <path d="M8 15h5" stroke-linecap="round"></path>
                </svg>
              </div>
              <div class="stat-info">
                <div class="stat-number">4</div>
                <div class="stat-label">数据字段</div>
              </div>
            </div>
          </div>
        </div>
        
        <div class="features-row">
          <div class="feature-card" @click="$router.push('/raw')">
            <div class="feature-header">
              <div class="feature-icon-wrapper">
                <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="featGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#B1B5E0"></stop>
                      <stop offset="100%" stop-color="#F7B8A8"></stop>
                    </linearGradient>
                  </defs>
                  <circle cx="24" cy="24" r="20" fill="url(#featGrad1)" fill-opacity="0.15" stroke="url(#featGrad1)" stroke-width="2"></circle>
                  <path d="M16 14h16c1.1 0 2 .9 2 2v16c0 1.1-.9 2-2 2H16c-1.1 0-2-.9-2-2V16c0-1.1.9-2 2-2z" fill="url(#featGrad1)" fill-opacity="0.3" stroke="url(#featGrad1)" stroke-width="2" stroke-linejoin="round"></path>
                  <path d="M16 20h16M16 26h16M16 32h10" stroke="url(#featGrad1)" stroke-width="2" stroke-linecap="round"></path>
                </svg>
              </div>
              <h3>原始消息</h3>
            </div>
            <p class="feature-desc">查看未经处理的 MQTT 原始消息，了解数据的原始格式</p>
            <button class="feature-btn">
              查看详情
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M9 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round"></path>
              </svg>
            </button>
          </div>

          <div class="feature-card" @click="$router.push('/parsed')">
            <div class="feature-header">
              <div class="feature-icon-wrapper">
                <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="featGrad2" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#F7B8A8"></stop>
                      <stop offset="100%" stop-color="#B1B5E0"></stop>
                    </linearGradient>
                  </defs>
                  <circle cx="24" cy="24" r="20" fill="url(#featGrad2)" fill-opacity="0.15" stroke="url(#featGrad2)" stroke-width="2"></circle>
                  <rect x="10" y="16" width="28" height="20" rx="3" fill="url(#featGrad2)" fill-opacity="0.3" stroke="url(#featGrad2)" stroke-width="2"></rect>
                  <line x1="14" y1="22" x2="34" y2="22" stroke="url(#featGrad2)" stroke-width="2" stroke-linecap="round"></line>
                  <line x1="14" y1="27" x2="34" y2="27" stroke="url(#featGrad2)" stroke-width="2" stroke-linecap="round"></line>
                  <line x1="14" y1="32" x2="26" y2="32" stroke="url(#featGrad2)" stroke-width="2" stroke-linecap="round"></line>
                </svg>
              </div>
              <h3>解析数据</h3>
            </div>
            <p class="feature-desc">对收到的数据进行解析，以表格形式展示试验箱号码、姓名等信息</p>
            <button class="feature-btn">
              查看详情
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
              <p class="status-detail">MQTT Broker: 10.42.76.240:1883</p>
              <p class="status-detail">Topic: class/iot26/checkin</p>
            </div>
          </div>
        </div>
      </div>
    `,
    setup() {
      const messageCount = Vue.ref(0)
      const isConnected = Vue.ref(false)
      let ws = null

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
        initWebSocket()
      })

      Vue.onUnmounted(() => {
        if (ws) {
          ws.close()
        }
      })

      return {
        messageCount,
        isConnected
      }
    }
  }
  
  window.HomePage = HomePage
})()
