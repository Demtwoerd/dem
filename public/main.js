const routes = [
  { path: '/login', name: 'Login', component: LoginPage },
  { path: '/register', name: 'Register', component: RegisterPage },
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

// 路由守卫：检查登录状态
// 1) 访问登录/注册页：已登录 -> 跳首页；未登录 -> 正常访问
// 2) 访问其他页面：已登录 -> 正常访问；未登录 -> 跳登录页
// 兼容两套登录态字段：smarthome_token（Vue组件登录）与 auth_user（auth.html 登录）
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('smarthome_token')
  const user = localStorage.getItem('auth_user')
  const isLoggedIn = !!(token || user)
  const isAuthPage = to.path === '/login' || to.path === '/register'

  if (isAuthPage) {
    if (isLoggedIn) {
      next('/')
    } else {
      next()
    }
  } else {
    if (isLoggedIn) {
      next()
    } else {
      next('/login')
    }
  }
})

// 根组件：登录/注册页使用独立全屏布局，其余页面保留原布局
const App = Vue.defineComponent({
  template: `
    <div v-if="isAuthPage" class="auth-wrapper">
      <router-view />
    </div>
    <div v-else class="app-container">
      <app-header />
      <main class="main-content">
        <router-view />
      </main>
    </div>
  `,
  components: {
    'app-header': AppHeader
  },
  computed: {
    isAuthPage() {
      const path = this.$route.path
      return path === '/login' || path === '/register'
    }
  }
})

const app = Vue.createApp(App)
app.use(router)
app.use(ElementPlus)
app.mount('#app')
