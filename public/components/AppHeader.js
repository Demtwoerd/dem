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
              <h1>{{ t('header.title') }}</h1>
              <p class="subtitle">{{ t('header.subtitle') }}</p>
            </div>
          </div>

          <div v-if="isLoggedIn" class="header-right">
            <nav class="nav-menu">
              <button
                v-for="item in navItems"
                :key="item.path"
                :class="['nav-item', { active: currentRoute === item.path }]"
                @click="$router.push(item.path)"
              >
                <span>{{ item.label }}</span>
              </button>
            </nav>

            <div class="user-section">
              <div class="user-icon" :title="username">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="12" cy="8" r="4" fill="#E8C4C4" fill-opacity="0.4" stroke="#E8C4C4" stroke-width="2"></circle>
                  <path d="M4 20c0-4 4-6 8-6s8 2 8 6" fill="#F7B8A8" fill-opacity="0.4" stroke="#F7B8A8" stroke-width="2" stroke-linecap="round"></path>
                </svg>
              </div>
              <span class="user-name">{{ username }}</span>
              <button class="logout-btn" @click="handleLogout">{{ t('header.logout') }}</button>
            </div>
            <div class="language-switcher">
              <button class="lang-btn" @click="toggleLang">
                <span class="lang-icon">
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.6"></circle>
                    <path d="M2 12h20" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"></path>
                    <path d="M12 2c2.5 3 4 6.5 4 10s-1.5 7-4 10c-2.5-3-4-6.5-4-10s1.5-7 4-10z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"></path>
                    <path d="M5 7l4 3M19 7l-4 3M5 17l4-3M19 17l-4-3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"></path>
                  </svg>
                </span>
                <span class="lang-label">{{ currentLangLabel }}</span>
                <span class="lang-indicator"></span>
              </button>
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
      const currentLocale = Vue.ref(window.I18N ? window.I18N.getLocale() : 'zh-CN')

      function t(key, params) {
        return window.I18N ? window.I18N.t(key, params) : key
      }

      // 初始化登录状态
      function checkLoginStatus() {
        try {
          const token = localStorage.getItem('smarthome_token')
          isLoggedIn.value = !!token
          // 优先显示真实姓名，没有则显示用户名
          const name = localStorage.getItem('smarthome_name') || ''
          const user = localStorage.getItem('smarthome_username') || ''
          username.value = name || user
        } catch (e) {
          isLoggedIn.value = false
          username.value = ''
        }
      }

      checkLoginStatus()

      const navItems = Vue.computed(function() {
        return [
          { path: '/', label: t('header.home') },
          { path: '/device', label: t('header.device_control') }
        ]
      })

      const currentLangLabel = Vue.computed(function() {
        const list = window.I18N ? window.I18N.getAvailableLocales() : []
        const found = list.find(function(l) { return l.code === currentLocale.value })
        return found ? found.label : currentLocale.value
      })

      function goHome() {
        router.push('/')
      }

      async function handleLogout() {
        // 先通知后端清除会话
        try {
          const token = localStorage.getItem('smarthome_token')
          const response = await fetch('/api/auth/logout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: token })
          })
          // 确保响应完整后再处理
          if (response.ok) {
            await response.json()
          }
        } catch (e) {
          // 请求被中止（如页面跳转）或网络错误，忽略继续本地登出
          console.warn('[登出] 服务器通知失败，继续本地登出:', e.message)
        }
        localStorage.removeItem('smarthome_token')
        localStorage.removeItem('smarthome_username')
        localStorage.removeItem('smarthome_name')
        localStorage.removeItem('smarthome_timestamp')
        isLoggedIn.value = false
        username.value = ''
        router.push('/auth')
      }

      function toggleLang() {
        if (!window.I18N) return
        const list = window.I18N.getAvailableLocales()
        const idx = list.findIndex(function(l) { return l.code === currentLocale.value })
        const next = list[(idx + 1) % list.length]
        window.I18N.setLocale(next.code)
        currentLocale.value = next.code
        // 强制刷新页面以重新渲染所有组件文案
        window.location.reload()
      }

      Vue.watch(function() { return route.path }, function(newPath) {
        currentRoute.value = newPath
        checkLoginStatus()
      })

      return {
        navItems,
        currentRoute,
        isLoggedIn,
        username,
        t,
        currentLocale,
        currentLangLabel,
        goHome,
        handleLogout,
        toggleLang
      }
    }
  }

  window.AppHeader = AppHeader
})()
