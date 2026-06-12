(function() {
  const HomePage = {
    template: `
      <div class="home-page">
        <div class="hero-section">
          <div class="hero-card">
            <div class="hero-content">
              <div class="icon-wrapper">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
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
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                  <line x1="8" y1="21" x2="16" y2="21"></line>
                  <line x1="12" y1="17" x2="12" y2="21"></line>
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
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                  <polyline points="9 22 9 12 15 12 15 22"></polyline>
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
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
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
                  <line x1="8" y1="6" x2="21" y2="6"></line>
                  <line x1="8" y1="12" x2="21" y2="12"></line>
                  <line x1="8" y1="18" x2="21" y2="18"></line>
                  <line x1="3" y1="6" x2="3.01" y2="6"></line>
                  <line x1="3" y1="12" x2="3.01" y2="12"></line>
                  <line x1="3" y1="18" x2="3.01" y2="18"></line>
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
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                  <polyline points="14 2 14 8 20 8"></polyline>
                  <line x1="16" y1="13" x2="8" y2="13"></line>
                  <line x1="16" y1="17" x2="8" y2="17"></line>
                  <polyline points="10 9 9 9 8 9"></polyline>
                </svg>
              </div>
              <h3>原始消息</h3>
            </div>
            <p class="feature-desc">查看未经处理的 MQTT 原始消息，了解数据的原始格式</p>
            <button class="feature-btn">
              查看详情
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M9 18l6-6-6-6"></path>
              </svg>
            </button>
          </div>
          
          <div class="feature-card" @click="$router.push('/parsed')">
            <div class="feature-header">
              <div class="feature-icon-wrapper">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <line x1="18" y1="20" x2="18" y2="10"></line>
                  <line x1="12" y1="20" x2="12" y2="4"></line>
                  <line x1="6" y1="20" x2="6" y2="14"></line>
                </svg>
              </div>
              <h3>解析数据</h3>
            </div>
            <p class="feature-desc">对收到的数据进行解析，以表格形式展示试验箱号码、姓名等信息</p>
            <button class="feature-btn">
              查看详情
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M9 18l6-6-6-6"></path>
              </svg>
            </button>
          </div>
        </div>
        
        <div class="connection-status">
          <div class="status-card">
            <div class="status-header">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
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
        ws = new WebSocket(`ws://${window.location.host}`)
        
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
