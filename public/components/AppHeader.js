(function() {
  const AppHeader = {
    template: `
      <header class="app-header">
        <div class="header-content">
          <div class="logo-section" @click="goHome" style="cursor: pointer;">
            <div class="logo-icon">
              <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#E8C4C4"></stop>
                    <stop offset="100%" stop-color="#F7B8A8"></stop>
                  </linearGradient>
                </defs>
                <circle cx="24" cy="24" r="20" fill="url(#logoGrad)" fill-opacity="0.15" stroke="url(#logoGrad)" stroke-width="2"></circle>
                <path d="M18 20c0-2 2-4 5-4h2c3 0 5 2 5 4v5c0 2-2 4-5 4h-1l-3 3v-3h-2c-3 0-5-2-5-4v-5z" fill="url(#logoGrad)" fill-opacity="0.3" stroke="url(#logoGrad)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>
                <circle cx="22" cy="22" r="2" fill="url(#logoGrad)"></circle>
                <circle cx="27" cy="22" r="2" fill="url(#logoGrad)"></circle>
              </svg>
            </div>
            <div class="title-group">
              <h1>OpenHarmony 家居设备控制系统</h1>
              <p class="subtitle">基于 OpenHarmony 操作系统</p>
            </div>
          </div>

          <div class="header-right">
            <nav v-if="isLoggedIn" class="nav-menu">
              <button
                v-for="item in navItems"
                :key="item.path"
                :class="['nav-item', { active: currentRoute === item.path }]"
                @click="$router.push(item.path)"
              >
                <span>{{ item.label }}</span>
              </button>
            </nav>

            <div v-if="isLoggedIn" class="user-section">
              <div class="user-icon" :title="username">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="12" cy="8" r="4" fill="#E8C4C4" fill-opacity="0.4" stroke="#E8C4C4" stroke-width="2"></circle>
                  <path d="M4 20c0-4 4-6 8-6s8 2 8 6" fill="#F7B8A8" fill-opacity="0.4" stroke="#F7B8A8" stroke-width="2" stroke-linecap="round"></path>
                </svg>
              </div>
              <span class="user-name">{{ username }}</span>
              <button class="logout-btn" @click="handleLogout">退出登录</button>
            </div>
          </div>
        </div>
      </header>
    `,
    setup() {
      const router = VueRouter.useRouter()
      const route = VueRouter.useRoute()
      const currentRoute = Vue.ref(route.path)

      const isLoggedIn = Vue.ref(false)
      const username = Vue.ref('')

      // 初始化登录状态
      // 兼容两套登录态字段：smarthome_token（Vue组件登录）与 auth_user（auth.html 登录）
      function checkLoginStatus() {
        try {
          const token = localStorage.getItem('smarthome_token')
          const user = localStorage.getItem('auth_user')
          isLoggedIn.value = !!(token || user)
          username.value =
            localStorage.getItem('smarthome_username') ||
            localStorage.getItem('auth_user') ||
            ''
        } catch (e) {
          isLoggedIn.value = false
          username.value = ''
        }
      }

      checkLoginStatus()

      const navItems = [
        { path: '/', label: '首页' },
        { path: '/device', label: '设备控制' }
      ]

      function goHome() {
        router.push('/')
      }

      function handleLogout() {
        // 清理登录态——必须与 auth.html 写入的字段完全对应
        localStorage.removeItem('smarthome_token')
        localStorage.removeItem('smarthome_username')
        localStorage.removeItem('auth_user')
        localStorage.removeItem('auth_name')
        isLoggedIn.value = false
        username.value = ''
        // 登录页是独立 HTML，不走 Vue 路由，故用 window.location.href 跳转
        window.location.href = '/auth.html'
      }

      Vue.watch(function() { return route.path }, function(newPath) {
        currentRoute.value = newPath
        // 每次路由变化时检查登录状态（确保不同页面切换时同步）
        checkLoginStatus()
      })

      return {
        navItems,
        currentRoute,
        isLoggedIn,
        username,
        goHome,
        handleLogout
      }
    }
  }

  window.AppHeader = AppHeader
})()
