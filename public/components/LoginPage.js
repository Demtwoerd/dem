/**
 * ============================================================
 *  LoginPage 登录页面组件（Soft Periwinkle + Peach Fuzz 色卡统一）
 * ============================================================
 *
 * 设计风格（严格限定色卡：Soft Periwinkle / Periwinkle / Peach Fuzz / Antique White / Classic White）：
 * - 背景：Soft Periwinkle 向左 → 右侧 Peach Fuzz 横向柔雾渐变 + 3 个大号朦胧光球
 * - 居中竖向圆角大卡片：Classic White 低透玻璃质感，柔和阴影 + 微弱内发光
 * - 四角 4 个悬浮气泡：分别对应门禁管理 / 温湿度 / 燃气监测 / 安防监控
 * - 输入框：Antique White 奶米白底 + 柔紫边框 + 左侧线性 SVG 图标 + 必填红色星号
 * - 登录按钮：横向 Soft Periwinkle → Peach Fuzz 渐变，大圆角 + 悬浮光影
 * - 底部标语：菱形装饰符号 + 浅灰小字「从今天起，让家更懂你」
 * - 冷（Periwinkle / 紫）暖（Peach Fuzz / 杏）平衡，柔和居家 + IoT 系统专业感
 *
 * 主要功能：
 * - 用户名 + 密码输入
 * - Element Plus 表单校验
 * - 登录成功写入 token 并跳转到首页
 * - 底部链接跳转到注册页 /register
 *
 * 技术栈：Vue3 Composition API + Element Plus + Vue Router
 * ============================================================
 */

(function() {
  const LoginPage = {
    // ------------------------------ 模板区域 ------------------------------
    // 结构：背景层 → 单张一体化大卡片 → [顶部品牌头 / 四角4气泡 / 中部表单区 / 底部跳转 / 底部标语]
    template: `
      <div class="login-page-wrapper">

        <!-- 背景装饰层：横向柔雾渐变（Soft Periwinkle → Peach Fuzz）+ 3 光球叠加 -->
        <div class="bg-decor">
          <div class="light-orb orb-1"></div>
          <div class="light-orb orb-2"></div>
          <div class="light-orb orb-3"></div>
        </div>

        <!-- 单张一体化主卡片：所有内容融合在同一张磨砂玻璃卡片内 -->
        <div class="main-card">

          <!-- 悬浮气泡装饰层：4 个气泡，轻盈漂浮在卡片四角空白处 -->
          <!-- 左上：门禁管理（冷色 Periwinkle）-->
          <div class="float-bubble bubble-1">
            <svg class="cool-metal-svg" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="6" y="3" width="12" height="18" rx="2" stroke="currentColor" stroke-width="1.3" fill="rgba(216, 216, 240, 0.18)"/>
              <circle cx="15" cy="12" r="1.3" stroke="currentColor" stroke-width="1.3"/>
              <path d="M12 11L12 13" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
            </svg>
            <span class="cool-metal">门禁管理</span>
          </div>

          <!-- 右上：温湿度（冷色 Periwinkle）-->
          <div class="float-bubble bubble-2">
            <svg class="cool-metal-svg" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 3C9 5 7 7.5 7 11C7 14 9 16 12 16C15 16 17 14 17 11C17 7.5 15 5 12 3Z" stroke="currentColor" stroke-width="1.3" fill="rgba(216, 216, 240, 0.18)"/>
              <circle cx="12" cy="12" r="1.5" stroke="currentColor" stroke-width="1.3" fill="rgba(184, 181, 224, 0.35)"/>
              <path d="M7 19L17 19" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
            </svg>
            <span class="cool-metal">温湿度</span>
          </div>

          <!-- 左下：燃气监测（冷色 Periwinkle）-->
          <div class="float-bubble bubble-3">
            <svg class="cool-metal-svg" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 3C12 3 18 8 18 14C18 17.5 15.5 20 12 20C8.5 20 6 17.5 6 14C6 10 9 8 9 8C9 10 10 11 12 11C14 11 15 10 15 8C12 8 13 5 12 3Z" stroke="currentColor" stroke-width="1.3" fill="rgba(244, 198, 168, 0.18)"/>
              <circle cx="12" cy="14" r="1.3" stroke="currentColor" stroke-width="1.3"/>
            </svg>
            <span class="cool-metal">燃气监测</span>
          </div>

          <!-- 右下：安防监控（冷色 Periwinkle）-->
          <div class="float-bubble bubble-4">
            <svg class="cool-metal-svg" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="13" r="3.8" stroke="currentColor" stroke-width="1.3" fill="rgba(216, 216, 240, 0.18)"/>
              <circle cx="12" cy="13" r="1.3" stroke="currentColor" stroke-width="1.3"/>
              <path d="M4 13L9 10V16L4 13Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" fill="rgba(184, 181, 224, 0.12)"/>
              <path d="M20 13L17 11V15L20 13Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
            </svg>
            <span class="cool-metal">安防监控</span>
          </div>

          <!-- 顶层：品牌头部（居中，Soft Periwinkle → Peach Fuzz 玻璃质感）-->
          <div class="brand-header">
            <div class="brand-big-logo">
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 3L3 11V21H21V11L12 3Z" stroke="#8E94D2" stroke-width="1.4" stroke-linejoin="round" fill="rgba(216, 216, 240, 0.2)"/>
                <path d="M9 21V13H15V21" stroke="#E0A888" stroke-width="1.4" stroke-linejoin="round"/>
                <circle cx="12" cy="17" r="0.8" fill="#E0A888"/>
              </svg>
            </div>
            <h1 class="brand-main-title">账号登录</h1>
            <p class="brand-subtitle">请输入您的用户名与密码，进入智能家居控制中心</p>
          </div>

          <!-- 中层核心：登录表单区域（居中，Antique White 奶米白输入框）-->
          <div class="form-content">
            <div class="form-area">

              <el-form
                ref="loginFormRef"
                :model="loginForm"
                :rules="loginRules"
                class="login-form centered-form"
                label-position="top"
                @submit.prevent="handleLogin"
              >
                <el-form-item prop="username" label="用户名">
                  <el-input
                    v-model="loginForm.username"
                    placeholder="请输入用户名"
                    size="large"
                    class="warm-input"
                    :prefix-icon="UserIcon"
                    clearable
                  />
                </el-form-item>

                <el-form-item prop="password" label="密码">
                  <el-input
                    v-model="loginForm.password"
                    type="password"
                    placeholder="请输入密码"
                    size="large"
                    class="warm-input"
                    show-password
                    :prefix-icon="LockIcon"
                    @keyup.enter="handleLogin"
                  />
                </el-form-item>

                <el-form-item>
                  <el-button
                    type="primary"
                    size="large"
                    class="warm-primary-btn"
                    :loading="loading"
                    @click="handleLogin"
                  >
                    <span v-if="!loading">立即登录</span>
                    <span v-else>登录中...</span>
                  </el-button>
                </el-form-item>
              </el-form>

              <div class="card-footer">
                <span>还没有账号？</span>
                <span class="link-text" @click="goRegister">立即注册</span>
              </div>

            </div>
          </div>

          <!-- 底层：底部标语（带菱形装饰）-->
          <div class="card-bottom-slogan">
            从今天起，让家更懂你
          </div>

        </div>
      </div>
    `,

    // ------------------------------ 逻辑区域 ------------------------------
    setup() {
      // 引入 Vue Router：路由跳转
      const router = VueRouter.useRouter()

      // 表单实例引用
      const loginFormRef = Vue.ref(null)

      // 响应式表单数据
      const loginForm = Vue.ref({
        username: '',
        password: ''
      })

      // 登录按钮加载状态
      const loading = Vue.ref(false)

      // Element Plus 图标：用户名（线性人形图标）
      const UserIcon = {
        template: `
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="12" cy="8" r="4" stroke="#9D9DC8" stroke-width="1.6"></circle>
            <path d="M4 20c0-4 4-6 8-6s8 2 8 6" stroke="#9D9DC8" stroke-width="1.6" stroke-linecap="round"></path>
          </svg>
        `
      }

      // Element Plus 图标：密码（线性锁形图标）
      const LockIcon = {
        template: `
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="5" y="11" width="14" height="10" rx="2" stroke="#9D9DC8" stroke-width="1.6"></rect>
            <path d="M8 11V7C8 4.8 9.8 3 12 3C14.2 3 16 4.8 16 7V11" stroke="#9D9DC8" stroke-width="1.6" stroke-linecap="round"></path>
            <circle cx="12" cy="16" r="1.3" stroke="#9D9DC8" stroke-width="1.6" fill="rgba(184, 181, 224, 0.25)"></circle>
          </svg>
        `
      }

      // Element Plus 表单校验规则
      const loginRules = {
        username: [
          { required: true, message: '请输入用户名', trigger: 'blur' },
          { min: 2, message: '用户名至少 2 个字符', trigger: 'blur' }
        ],
        password: [
          { required: true, message: '请输入密码', trigger: 'blur' },
          { min: 6, message: '密码至少 6 位', trigger: 'blur' }
        ]
      }

      // 登录处理：表单校验通过后写入 token 并跳转
      function handleLogin() {
        if (!loginFormRef.value) return

        loginFormRef.value.validate((valid) => {
          if (!valid) return

          loading.value = true

          // 模拟后端校验：从 localStorage 读取已注册用户
          setTimeout(() => {
            const users = JSON.parse(localStorage.getItem('smarthome_users') || '[]')
            const matchedUser = users.find(
              u => u.username === loginForm.value.username && u.password === loginForm.value.password
            )

            if (matchedUser) {
              // 登录成功：写入 token 和用户名
              const token = 'token_' + Date.now() + '_' + Math.random().toString(36).substr(2, 8)
              localStorage.setItem('smarthome_token', token)
              localStorage.setItem('smarthome_username', matchedUser.username)

              // 跳转到系统首页
              router.push('/')
            } else {
              // 账号或密码错误：使用 Element Plus Message 提示
              ElementPlus.ElMessage({
                type: 'warning',
                message: '用户名或密码错误，请先注册或检查输入',
                showClose: true
              })
              loading.value = false
            }
          }, 600)
        })
      }

      // 跳转到注册页
      function goRegister() {
        router.push('/register')
      }

      // 对外暴露模板使用的变量和方法
      return {
        loginFormRef,
        loginForm,
        loginRules,
        loading,
        UserIcon,
        LockIcon,
        handleLogin,
        goRegister
      }
    }
  }

  // 挂载到全局 window，供 main.js 路由使用
  window.LoginPage = LoginPage
})()
