(function() {
  const AppHeader = {
    template: `
      <header class="app-header">
        <div class="header-content">
          <div class="logo-section">
            <div class="logo-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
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
    data() {
      return {
        currentRoute: '/'
      }
    },
    watch: {
      '$route.path'(newPath) {
        this.currentRoute = newPath
      }
    },
    mounted() {
      this.currentRoute = this.$route.path
    },
    setup() {
      const navItems = [
        { path: '/', label: '首页' },
        { path: '/raw', label: '原始消息' },
        { path: '/parsed', label: '解析数据' }
      ]
      
      return {
        navItems
      }
    }
  }
  
  window.AppHeader = AppHeader
})()
