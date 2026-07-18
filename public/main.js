const routes = [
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
  // 敏感命令：加密发送
  if (type === 'door-control' || type === 'command') {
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
      console.error('[加密发送] 加密失败，回退明文:', e.message);
      ws.send(JSON.stringify(payloadObj));
      return false;
    }
  }
  // 非敏感命令：明文发送
  ws.send(JSON.stringify(payloadObj));
  return true;
}

// 路由守卫：检查登录状态
// 1) 未登录访问任何业务页 -> 跳 /auth.html（独立登录页）
// 2) 已登录 -> 正常访问
// 登录态字段：smarthome_token / smarthome_username（由 auth.html 写入）
router.beforeEach((to, from, next) => {
  try {
    const token = localStorage.getItem('smarthome_token')
    const isLoggedIn = !!token

    if (isLoggedIn) {
      next()
    } else {
      window.location.href = '/auth.html'
    }
  } catch (e) {
    // localStorage 不可用时，直接跳转登录页
    console.warn('localStorage 访问失败，跳转登录页', e)
    window.location.href = '/auth.html'
  }
})

// 根组件：统一布局（登录页已移除，改为独立 HTML）
const App = Vue.defineComponent({
  template: `
    <div class="app-container">
      <app-header />
      <main class="main-content">
        <router-view />
      </main>
      <voice-float-button />
    </div>
  `,
  components: {
    'app-header': AppHeader,
    'voice-float-button': VoiceFloatButton
  }
})

const app = Vue.createApp(App)
app.use(router)
app.use(ElementPlus)
app.mount('#app')
