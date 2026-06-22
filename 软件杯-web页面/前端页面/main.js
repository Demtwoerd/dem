const routes = [
  { path: '/', name: 'Home', component: HomePage },
  { path: '/device', name: 'DeviceHub', component: DeviceHub },
  { path: '/device/temp-humidity', name: 'TempHumidityModule', component: TempHumidityModule },
  { path: '/device/gas', name: 'GasModule', component: GasModule },
  { path: '/device/light', name: 'LightModule', component: LightModule },
  { path: '/device/door', name: 'DoorModule', component: DoorModule },
  { path: '/device/ac', name: 'AcModule', component: AcModule },
  { path: '/device/oled', name: 'OledDisplay', component: OledDisplay }
]

const router = VueRouter.createRouter({
  history: VueRouter.createWebHashHistory(),
  routes
})

// 路由守卫：检查登录状态
// 1) 未登录访问任何业务页 -> 跳 /auth.html（独立登录页）
// 2) 已登录 -> 正常访问
// 兼容两套登录态字段：smarthome_token 与 auth_user
router.beforeEach((to, from, next) => {
  try {
    const token = localStorage.getItem('smarthome_token')
    const user = localStorage.getItem('auth_user')
    const isLoggedIn = !!(token || user)
    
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
    </div>
  `,
  components: {
    'app-header': AppHeader
  }
})

const app = Vue.createApp(App)
app.use(router)
app.use(ElementPlus)
app.mount('#app')
