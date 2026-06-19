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
            class="device-card"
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
              <button class="btn btn-primary" @click.stop="goToModule(module.path)">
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

      const modules = Vue.ref([
        {
          id: 'temp-humidity',
          name: '温湿度传感器',
          description: 'AHT20 环境温湿度实时监测',
          path: '/device/temp-humidity',
          online: false,
          icon: '<defs><linearGradient id="hub-temp" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#E8C4C4"></stop><stop offset="100%" stop-color="#F7B8A8"></stop></linearGradient></defs><circle cx="24" cy="24" r="20" fill="url(#hub-temp)" fill-opacity="0.15" stroke="url(#hub-temp)" stroke-width="2"></circle><path d="M24 14v20" stroke="url(#hub-temp)" stroke-width="3" stroke-linecap="round"></path><circle cx="24" cy="38" r="5" fill="url(#hub-temp)" fill-opacity="0.4" stroke="url(#hub-temp)" stroke-width="2"></circle><circle cx="24" cy="38" r="2" fill="url(#hub-temp)"></circle>'
        },
        {
          id: 'gas',
          name: '可燃气体检测',
          description: 'MQ-2 可燃气体浓度与报警监测',
          path: '/device/gas',
          online: false,
          icon: '<defs><linearGradient id="hub-gas" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#E8C4C4"></stop><stop offset="100%" stop-color="#F7B8A8"></stop></linearGradient></defs><circle cx="24" cy="24" r="20" fill="url(#hub-gas)" fill-opacity="0.15" stroke="url(#hub-gas)" stroke-width="2"></circle><path d="M18 30c2-4 10-4 12 0" fill="url(#hub-gas)" fill-opacity="0.3" stroke="url(#hub-gas)" stroke-width="2"></path><path d="M20 24c1-2 7-2 8 0" fill="url(#hub-gas)" fill-opacity="0.2" stroke="url(#hub-gas)" stroke-width="2"></path><circle cx="24" cy="16" r="2" fill="url(#hub-gas)"></circle>'
        },
        {
          id: 'light',
          name: '智能感应灯',
          description: '人体感应 + 环境光线自动控制',
          path: '/device/light',
          online: false,
          icon: '<defs><linearGradient id="hub-light" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#E8C4C4"></stop><stop offset="100%" stop-color="#F7B8A8"></stop></linearGradient></defs><circle cx="24" cy="24" r="20" fill="url(#hub-light)" fill-opacity="0.15" stroke="url(#hub-light)" stroke-width="2"></circle><circle cx="24" cy="22" r="8" fill="url(#hub-light)" fill-opacity="0.3" stroke="url(#hub-light)" stroke-width="2"></circle><line x1="24" y1="32" x2="24" y2="36" stroke="url(#hub-light)" stroke-width="2" stroke-linecap="round"></line><line x1="18" y1="38" x2="30" y2="38" stroke="url(#hub-light)" stroke-width="2" stroke-linecap="round"></line><circle cx="24" cy="22" r="3" fill="url(#hub-light)"></circle>'
        },
        {
          id: 'door',
          name: '门禁控制',
          description: '智能门锁状态与开门记录',
          path: '/device/door',
          online: false,
          icon: '<defs><linearGradient id="hub-door" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#B1B5E0"></stop><stop offset="100%" stop-color="#C4C4E8"></stop></linearGradient></defs><circle cx="24" cy="24" r="20" fill="url(#hub-door)" fill-opacity="0.15" stroke="url(#hub-door)" stroke-width="2"></circle><rect x="18" y="14" width="12" height="22" rx="1" fill="url(#hub-door)" fill-opacity="0.2" stroke="url(#hub-door)" stroke-width="2"></rect><circle cx="27" cy="26" r="1.5" fill="url(#hub-door)"></circle><path d="M20 42h8" stroke="url(#hub-door)" stroke-width="2" stroke-linecap="round"></path>'
        },
        {
          id: 'ac',
          name: '智能空调',
          description: '运行模式、设定温度远程控制',
          path: '/device/ac',
          online: false,
          icon: '<defs><linearGradient id="hub-ac" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#B1B5E0"></stop><stop offset="100%" stop-color="#C4C4E8"></stop></linearGradient></defs><circle cx="24" cy="24" r="20" fill="url(#hub-ac)" fill-opacity="0.15" stroke="url(#hub-ac)" stroke-width="2"></circle><rect x="12" y="16" width="24" height="12" rx="2" fill="url(#hub-ac)" fill-opacity="0.2" stroke="url(#hub-ac)" stroke-width="2"></rect><line x1="15" y1="22" x2="33" y2="22" stroke="url(#hub-ac)" stroke-width="1.5"></line><line x1="18" y1="20" x2="21" y2="20" stroke="url(#hub-ac)" stroke-width="1.5"></line><path d="M18 34l2 4M24 34l2 4M30 34l2 4" stroke="url(#hub-ac)" stroke-width="2" stroke-linecap="round"></path>'
        }
      ])

      // 根据服务端推送更新各模块在线状态
      function updateModuleStatus(statusData) {
        modules.value.forEach((m) => {
          if (statusData[m.id]) {
            m.online = statusData[m.id].online
          }
        })
      }

      // 检查系统整体连接状态（只要有一个设备在线就判定系统正常）
      function updateSystemConnected() {
        isConnected.value = modules.value.some(m => m.online)
      }

      // 建立 WebSocket 连接
      function connectWebSocket() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        ws = new WebSocket(`${protocol}//${window.location.host}`);

        ws.onopen = () => {
          console.log('[DeviceHub] WebSocket 已连接');
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === 'status') {
              updateModuleStatus(msg.data);
              updateSystemConnected();
            }
          } catch (e) {
            console.error('[DeviceHub] 消息解析失败:', e);
          }
        };

        ws.onclose = () => {
          console.log('[DeviceHub] WebSocket 已断开，3秒后重连...');
          isConnected.value = false;
          setTimeout(connectWebSocket, 3000);
        };

        ws.onerror = (err) => {
          console.error('[DeviceHub] WebSocket 错误:', err);
        };
      }

      // 组件挂载时启动连接
      Vue.onMounted(() => {
        connectWebSocket();
      });

      // 组件卸载时关闭连接
      Vue.onBeforeUnmount(() => {
        if (ws) {
          ws.close();
          ws = null;
        }
      });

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
