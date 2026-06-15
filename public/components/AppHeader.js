(function() {
  const AppHeader = {
    template: `
      <header class="app-header">
        <div class="header-content">
          <div class="logo-section">
            <div class="logo-icon">
              <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#B1B5E0"></stop>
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
        </div>
      </header>
    `,
    setup() {
      const route = VueRouter.useRoute()
      const currentRoute = Vue.ref(route.path)

      const navItems = [
        { path: '/', label: '首页' },
        { path: '/raw', label: '原始消息' },
        { path: '/parsed', label: '解析数据' },
        { path: '/device', label: '设备数据' }
      ]

      Vue.watch(function() { return route.path }, function(newPath) {
        currentRoute.value = newPath
      })

      return {
        navItems,
        currentRoute
      }
    }
  }

  window.AppHeader = AppHeader
})()
