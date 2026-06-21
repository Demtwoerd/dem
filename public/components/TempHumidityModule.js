(function() {
  const TempHumidityModule = {
    template: `
      <div class="module-page">
        <div class="breadcrumb">
          <a @click="$router.push('/')">首页</a>
          <span class="sep">/</span>
          <a @click="$router.push('/device')">设备控制</a>
          <span class="sep">/</span>
          <span class="current">温湿度传感器</span>
        </div>

        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>温湿度传感器</h2>
              <p>通过 I2C 接口读取 AHT20 传感器数据，实时解析环境温湿度</p>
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

        <div class="status-card">
          <div class="status-row">
            <span :class="['status-tag', isConnected ? 'connected' : 'disconnected']">
              {{ isConnected ? '已连接' : '未连接' }}
            </span>
            <span class="status-text">共 {{ messages.length }} 条数据记录</span>
          </div>
        </div>

        <div class="tab-switcher">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            :class="['tab-btn', { active: activeTab === tab.id }]"
            @click="activeTab = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>

        <!-- 主页 Tab: 实时数据 + 控制 -->
        <div v-if="activeTab === 'home'" class="module-content">
          <div class="data-cards">
            <div class="data-card">
              <div class="data-label">温度</div>
              <div class="data-value">{{ latestTemperature }} <span class="unit">℃</span></div>
              <div class="data-status">
                <span :class="['status-tag', 'connected']">正常</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">湿度</div>
              <div class="data-value">{{ latestHumidity }} <span class="unit">%RH</span></div>
              <div class="data-status">
                <span :class="['status-tag', 'connected']">正常</span>
              </div>
            </div>
          </div>

          <div v-if="messages.length === 0" class="empty-state">
            <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="thGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#E8C4C4"></stop>
                  <stop offset="100%" stop-color="#F7B8A8"></stop>
                </linearGradient>
              </defs>
              <circle cx="32" cy="32" r="28" stroke="url(#thGrad)" stroke-width="2.5" fill="url(#thGrad)" fill-opacity="0.1"></circle>
              <path d="M32 18v20c0 4-3 7-7 7s-7-3-7-7 3-7 7-7" fill="url(#thGrad)" fill-opacity="0.2" stroke="url(#thGrad)" stroke-width="2.5"></path>
              <circle cx="32" cy="32" r="3" fill="url(#thGrad)"></circle>
            </svg>
            <p>暂无数据</p>
            <p class="empty-hint">等待 AHT20 传感器数据推送...</p>
          </div>
        </div>

        <!-- 原始消息 Tab -->
        <div v-if="activeTab === 'raw'" class="module-content">
          <div v-if="messages.length === 0" class="empty-state">
            <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="rawGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#E8C4C4"></stop>
                  <stop offset="100%" stop-color="#F7B8A8"></stop>
                </linearGradient>
              </defs>
              <circle cx="32" cy="32" r="28" stroke="url(#rawGrad1)" stroke-width="2.5" fill="url(#rawGrad1)" fill-opacity="0.1"></circle>
              <path d="M20 28c0-3 2-5 5-5h14c3 0 5 2 5 5v6c0 3-2 5-5 5H30l-6 5v-5h-4c-3 0-5-2-5-5v-6z" fill="url(#rawGrad1)" fill-opacity="0.15" stroke="url(#rawGrad1)" stroke-width="2.5"></path>
              <circle cx="26" cy="31" r="2.5" fill="url(#rawGrad1)"></circle>
              <circle cx="32" cy="31" r="2.5" fill="url(#rawGrad1)"></circle>
              <circle cx="38" cy="31" r="2.5" fill="url(#rawGrad1)"></circle>
            </svg>
            <p>暂无消息</p>
            <p class="empty-hint">等待温湿度传感器原始消息推送...</p>
          </div>

          <div v-else class="message-list-scroll">
            <div class="message-timeline">
              <div
                v-for="(msg, index) in messages.slice(0, 50)"
                :key="msg.id"
                class="timeline-item"
              >
                <div class="timeline-dot"></div>
                <div class="timeline-content">
                  <div class="timeline-time">{{ msg.timestamp }}</div>
                  <div class="message-card">
                    <div class="message-meta">
                      <span class="meta-item">序号: {{ index + 1 }}</span>
                      <span class="meta-item">模块: 温湿度</span>
                    </div>
                    <pre class="message-body">{{ msg.payload }}</pre>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 解析数据 Tab -->
        <div v-if="activeTab === 'parsed'" class="module-content">
          <div v-if="displayMessages.length === 0" class="empty-state">
            <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="parseGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#E8C4C4"></stop>
                  <stop offset="100%" stop-color="#F7B8A8"></stop>
                </linearGradient>
              </defs>
              <circle cx="32" cy="32" r="28" stroke="url(#parseGrad1)" stroke-width="2.5" fill="url(#parseGrad1)" fill-opacity="0.1"></circle>
              <rect x="18" y="22" width="28" height="20" rx="3" fill="url(#parseGrad1)" fill-opacity="0.15" stroke="url(#parseGrad1)" stroke-width="2.5"></rect>
              <line x1="24" y1="30" x2="40" y2="30" stroke="url(#parseGrad1)" stroke-width="2" stroke-linecap="round"></line>
              <line x1="24" y1="35" x2="40" y2="35" stroke="url(#parseGrad1)" stroke-width="2" stroke-linecap="round"></line>
            </svg>
            <p>暂无数据</p>
            <p class="empty-hint">等待温湿度传感器解析数据推送...</p>
          </div>

          <div v-else class="message-list-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>温度</th>
                  <th>湿度</th>
                  <th>传感器状态</th>
                  <th>时间</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in displayMessages" :key="item._key">
                  <td>{{ item.temperature }}</td>
                  <td>{{ item.humidity }}</td>
                  <td>
                    <span :class="['status-tag', item.statusText === '正常' ? 'connected' : 'disconnected']">
                      {{ item.statusText }}
                    </span>
                  </td>
                <td>{{ item.time }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `,
    setup() {
      const MODULE_ID = 'temp-humidity'
      const messages = Vue.ref([])
      const isConnected = Vue.ref(false)
      const activeTab = Vue.ref('home')
      let ws = null

      function connectWebSocket() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        ws = new WebSocket(`${protocol}//${window.location.host}`);

        ws.onopen = () => { console.log(`[${MODULE_ID}] WebSocket 已连接`); };
        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === 'history') {
              messages.value = msg.data.filter(m => m.module === MODULE_ID);
            } else if (msg.type === 'new' && msg.data.module === MODULE_ID) {
              messages.value.unshift(msg.data);
              if (messages.value.length > 50) messages.value.pop();
            } else if (msg.type === 'status') {
              isConnected.value = msg.data[MODULE_ID] ? msg.data[MODULE_ID].online : false;
            } else if (msg.type === 'cleared') {
              messages.value = [];
            }
          } catch (e) { console.error(`[${MODULE_ID}] 消息解析失败:`, e); }
        };
        ws.onclose = () => {
          console.log(`[${MODULE_ID}] WebSocket 已断开，3秒后重连...`);
          isConnected.value = false;
          setTimeout(connectWebSocket, 3000);
        };
        ws.onerror = (err) => { console.error(`[${MODULE_ID}] WebSocket 错误:`, err); };
      }

      Vue.onMounted(() => { connectWebSocket(); });
      Vue.onBeforeUnmount(() => { if (ws) { ws.close(); ws = null; } });

      const tabs = [
        { id: 'home', label: '模块主页' },
        { id: 'raw', label: '原始消息' },
        { id: 'parsed', label: '解析数据' }
      ]

      const latestTemperature = Vue.computed(function() {
        if (messages.value.length === 0) return '--'
        try {
          const parsed = JSON.parse(messages.value[0].payload)
          const temp = parsed.temperature !== undefined ? parsed.temperature : parsed.temp
          return temp !== undefined && temp !== '' ? Number(temp).toFixed(1) : '--'
        } catch (e) {
          return '--'
        }
      })

      const latestHumidity = Vue.computed(function() {
        if (messages.value.length === 0) return '--'
        try {
          const parsed = JSON.parse(messages.value[0].payload)
          const hum = parsed.humidity !== undefined ? parsed.humidity : parsed.humi
          return hum !== undefined && hum !== '' ? Number(hum).toFixed(1) : '--'
        } catch (e) {
          return '--'
        }
      })

      const displayMessages = Vue.computed(function() {
        return messages.value.slice(0, 50).map(function(msg) {
          try {
            const parsed = JSON.parse(msg.payload)
            const tempVal = parsed.temperature !== undefined ? parsed.temperature : parsed.temp
            const humVal = parsed.humidity !== undefined ? parsed.humidity : parsed.humi
            return {
              temperature: (tempVal !== undefined && tempVal !== '' ? Number(tempVal).toFixed(1) : '--') + ' ℃',
              humidity: (humVal !== undefined && humVal !== '' ? Number(humVal).toFixed(1) : '--') + ' %RH',
              statusText: parsed.status || '正常',
              time: parsed.time || msg.timestamp,
              _key: msg.id
            }
          } catch (e) {
            return {
              temperature: '-- ℃',
              humidity: '-- %RH',
              statusText: '异常',
              time: msg.timestamp,
              _key: msg.id
            }
          }
        })
      })

      function refreshData() {
        console.log('Refresh temp-humidity data')
      }

      function clearMessages() {
        messages.value = []
      }

      return {
        messages,
        isConnected,
        activeTab,
        tabs,
        latestTemperature,
        latestHumidity,
        displayMessages,
        refreshData,
        clearMessages
      }
    }
  }

  window.TempHumidityModule = TempHumidityModule
})()
