// 全局鉴权辅助函数：供旧组件（RawMessages/ParsedData等）使用
// 新组件已通过 WebSocketService.send() 自动注入 token
window.getAuthToken = function() {
  try { return localStorage.getItem('smarthome_token') || '' } catch (e) { return '' }
}
window.authFetch = function(url, options) {
  options = options || {}
  const token = window.getAuthToken()
  if (token) {
    options.headers = Object.assign({}, options.headers || {}, { 'Authorization': 'Bearer ' + token })
  }
  return fetch(url, options)
}

const routes = [
  { path: '/auth', name: 'Auth', component: AuthLogin, meta: { public: true } },
  { path: '/', name: 'Home', component: HomePage },
  { path: '/device', name: 'DeviceHub', component: DeviceHub },
  { path: '/device/temp-humidity', name: 'TempHumidityModule', component: TempHumidityModule },
  { path: '/device/gas', name: 'GasModule', component: GasModule },
  { path: '/device/light', name: 'LightModule', component: LightModule },
  { path: '/device/door', name: 'DoorModule', component: DoorModule },
  { path: '/device/ac', name: 'AcModule', component: AcModule }
]

const router = VueRouter.createRouter({
  history: VueRouter.createWebHashHistory(),
  routes
})

// 🔐 全局安全消息发送辅助函数
// - 敏感命令（door-control, command）：加密发送
// - 非敏感命令（clear, refresh）：明文发送
// - 依赖：window.SmartHomeCrypto（在 crypto.js 中定义）
// - 依赖：localStorage 中的 smarthome_token / smarthome_username / smarthome_timestamp
window.sendSecuredMessage = async function(ws, payloadObj) {
  if (!ws || ws.readyState !== WebSocket.OPEN) {
    console.warn('[加密发送] WebSocket 未就绪，跳过');
    return false;
  }
  const type = payloadObj.type;
  // 敏感命令：加密发送（门禁/空调电机灯控/硬件通用控制）
  if (type === 'door-control' || type === 'command' || type === 'light-control') {
    try {
      const token = localStorage.getItem('smarthome_token');
      const username = localStorage.getItem('smarthome_username');
      const timestamp = Number(localStorage.getItem('smarthome_timestamp') || 0);
      if (!token || !username || !timestamp) {
        console.warn('[加密发送] 缺少会话凭据，无法加密');
        return false;
      }
      const key = await window.SmartHomeCrypto.deriveSessionKey(username, timestamp);
      const cipher = await window.SmartHomeCrypto.encryptMessage(key, JSON.stringify(payloadObj));
      const wrapper = {
        encrypted: true,
        token: token,
        cipher: cipher
      };
      ws.send(JSON.stringify(wrapper));
      console.log(`[加密发送] 🔐 已加密消息已发送: ${type}`);
      return true;
    } catch (e) {
      console.error('[加密发送] 加密失败，拒绝发送敏感命令:', e.message);
      return false;
    }
  }
  // 非敏感命令：明文发送
  ws.send(JSON.stringify(payloadObj));
  return true;
}

// 路由守卫：检查登录状态
// 1) 未登录访问非公开页 -> 跳 /auth（Vue 路由登录页）
// 2) 已登录访问 /auth -> 跳首页
// 3) 其他情况 -> 正常放行
router.beforeEach((to, from, next) => {
  try {
    const token = localStorage.getItem('smarthome_token')
    const isLoggedIn = !!token

    if (to.meta.public) {
      // 公开路由
      if (isLoggedIn && to.path === '/auth') {
        next('/')
      } else {
        next()
      }
    } else {
      // 需要登录的路由
      if (isLoggedIn) {
        next()
      } else {
        next('/auth')
      }
    }
  } catch (e) {
    console.warn('localStorage 访问失败，跳转登录页', e)
    next('/auth')
  }
})

// 根组件：统一布局，auth 页面使用全屏布局
const App = Vue.defineComponent({
  template: `
    <div :class="['app-container', { 'auth-layout': isAuthPage }]">
      <app-header v-if="!isAuthPage" />
      <router-view />
      <voice-float-button v-if="!isAuthPage" />
    </div>
  `,
  components: {
    'app-header': AppHeader,
    'voice-float-button': VoiceFloatButton
  },
  setup() {
    const route = VueRouter.useRoute()
    const isAuthPage = Vue.computed(() => route.path === '/auth')
    return { isAuthPage }
  }
})

const app = Vue.createApp(App)
app.use(router)
app.use(ElementPlus)
app.mount('#app')
