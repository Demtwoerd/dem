/**
 * ============================================================
 *  RegisterPage 注册页面组件（单卡一体化）
 * ============================================================
 *
 * 设计风格：
 * - 单张一体化磨砂玻璃暖米色大圆角卡片
 * - 6个小型圆形悬浮气泡环绕在表单四周，作为氛围装饰
 * - 表单居中作为视觉核心，气泡为轻量化点缀
 * - 延续项目温暖柔和莫兰迪 UI 风格
 *
 * 主要功能：
 * - 用户名 + 密码 + 确认密码表单校验
 * - 用户名存在性检查（localStorage 模拟）
 * - 注册成功跳转到 /login
 * - "已有账号？返回登录" 跳转文字链接
 *
 * 技术栈：Vue3 Composition API + Element Plus + Vue Router
 * ============================================================
 */

(function() {
  const RegisterPage = {
    // ------------------------------ 模板区域 ------------------------------
    // 结构：背景层 → 单张一体化大卡片 → [顶部品牌头 / 中部表单区(含6气泡) / 底部标语]
    template: `
      <div class="login-page-wrapper">

        <!-- 背景装饰层：多层漫射暖光光球 + 漂浮动画（冷/暖两色系）-->
        <div class="bg-decor">
          <!-- 主色层：3 个大尺寸核心光球 -->
          <div class="light-orb orb-1"></div>
          <div class="light-orb orb-2"></div>
          <div class="light-orb orb-3"></div>
          <!-- 中景层：2 个中尺寸光球，增加层次 -->
          <div class="light-orb orb-mid-1"></div>
          <div class="light-orb orb-mid-2"></div>
          <!-- 点缀层：2 个小尺寸光点 -->
          <div class="light-orb orb-sparkle-1"></div>
          <div class="light-orb orb-sparkle-2"></div>
        </div>

        <!-- 单张一体化主卡片：所有内容融合在同一张磨砂玻璃卡片内 -->
        <div class="main-card">

          <!-- 悬浮气泡装饰层：6 个圆形气泡，轻盈漂浮在卡片外围空白处 -->
          <!-- 左上：智能照明（暖色金属） -->
          <div class="float-bubble bubble-1">
            <svg class="warm-metal-svg" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2C9 2 7 4 7 7.5C7 9.5 8 11 9 12V15H15V12C16 11 17 9.5 17 7.5C17 4 15 2 12 2Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" fill="rgba(255, 220, 180, 0.22)"/>
              <path d="M10 18H14" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
              <path d="M10 20H14" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
            </svg>
            <span class="warm-metal">智能照明</span>
          </div>

          <!-- 右上：空调控制（冷色金属） -->
          <div class="float-bubble bubble-2">
            <svg class="cool-metal-svg" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="4" y="5" width="16" height="8" rx="1.5" stroke="currentColor" stroke-width="1.3" fill="rgba(200, 200, 240, 0.22)"/>
              <path d="M7 8H17" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
              <path d="M6 15C7 16.5 5 17.5 6 19" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
              <path d="M12 15C13 16.5 11 17.5 12 19" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
              <path d="M18 15C19 16.5 17 17.5 18 19" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
            </svg>
            <span class="cool-metal">空调控制</span>
          </div>

          <!-- 左中：门禁管理（冷色金属） -->
          <div class="float-bubble bubble-3">
            <svg class="cool-metal-svg" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="6" y="3" width="12" height="18" rx="1.5" stroke="currentColor" stroke-width="1.3" fill="rgba(200, 200, 240, 0.22)"/>
              <circle cx="15" cy="12" r="1.2" stroke="currentColor" stroke-width="1.3" fill="rgba(220, 220, 245, 0.28)"/>
            </svg>
            <span class="cool-metal">门禁管理</span>
          </div>

          <!-- 右中：温湿度（暖色金属） -->
          <div class="float-bubble bubble-4">
            <svg class="warm-metal-svg" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="6.5" stroke="currentColor" stroke-width="1.3" fill="rgba(255, 220, 180, 0.18)"/>
              <circle cx="12" cy="12" r="1.6" stroke="currentColor" stroke-width="1.3" fill="rgba(255, 200, 160, 0.28)"/>
              <path d="M12 5V7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
            </svg>
            <span class="warm-metal">温湿度</span>
          </div>

          <!-- 左下：燃气监测（暖色金属） -->
          <div class="float-bubble bubble-5">
            <svg class="warm-metal-svg" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 3C12 3 18 8 18 14C18 17.5 15.5 20 12 20C8.5 20 6 17.5 6 14C6 10 9 8 9 8C9 10 10 11 12 11C14 11 15 10 15 8C12 8 13 5 12 3Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" fill="rgba(255, 200, 160, 0.25)"/>
            </svg>
            <span class="warm-metal">燃气监测</span>
          </div>

          <!-- 右下：安防监控（冷色金属） -->
          <div class="float-bubble bubble-6">
            <svg class="cool-metal-svg" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="13" r="3.5" stroke="currentColor" stroke-width="1.3" fill="rgba(200, 200, 240, 0.25)"/>
              <circle cx="12" cy="13" r="1.2" stroke="currentColor" stroke-width="1.3"/>
              <path d="M4 13L9 10V16L4 13Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" fill="rgba(220, 220, 245, 0.18)"/>
            </svg>
            <span class="cool-metal">安防监控</span>
          </div>

          <!-- 顶层：品牌头部（居中）-->
          <div class="brand-header">
            <div class="brand-big-logo">
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 3L3 11V21H21V11L12 3Z" stroke="#E8A08F" stroke-width="1.3" stroke-linejoin="round" fill="rgba(247, 184, 168, 0.14)"/>
                <path d="M9 21V13H15V21" stroke="#8E94D2" stroke-width="1.3" stroke-linejoin="round"/>
              </svg>
            </div>
            <h1 class="brand-main-title">欢迎加入智能家居</h1>
            <p class="brand-subtitle">注册账号，开启智慧温暖家居生活</p>
          </div>

          <!-- 中层核心：注册表单区域（仅含表单内容主体）-->
          <div class="form-content">
            <h2 class="form-title">创建账号</h2>
            <p class="form-desc">注册后即可享受完整的智能家居控制体验</p>

              <el-form
                ref="registerFormRef"
                :model="registerForm"
                :rules="registerRules"
                class="login-form centered-form"
                label-position="top"
                @submit.prevent="handleRegister"
              >
                <el-form-item prop="username" label="用户名">
                  <el-input
                    v-model="registerForm.username"
                    placeholder="请设置您的用户名"
                    size="large"
                    class="warm-input"
                    :prefix-icon="UserIcon"
                    clearable
                  />
                </el-form-item>

                <el-form-item prop="password" label="密码">
                  <el-input
                    v-model="registerForm.password"
                    type="password"
                    placeholder="请设置 6 位以上密码"
                    size="large"
                    class="warm-input"
                    show-password
                    :prefix-icon="LockIcon"
                  />
                </el-form-item>

                <el-form-item prop="confirmPassword" label="确认密码">
                  <el-input
                    v-model="registerForm.confirmPassword"
                    type="password"
                    placeholder="请再次输入密码"
                    size="large"
                    class="warm-input"
                    show-password
                    :prefix-icon="LockIcon"
                    @keyup.enter="handleRegister"
                  />
                </el-form-item>

                <el-form-item>
                  <el-button
                    type="primary"
                    size="large"
                    class="warm-primary-btn"
                    :loading="loading"
                    @click="handleRegister"
                  >
                    <span v-if="!loading">立即注册</span>
                    <span v-else>注册中...</span>
                  </el-button>
                </el-form-item>
              </el-form>

              <div class="card-footer">
                <span>已有账号？</span>
                <span class="link-text" @click="goLogin">返回登录</span>
              </div>
          </div>

          <!-- 底层：底部标语 -->
          <div class="card-bottom-slogan">
            ◆ 从今天起，让家更懂你 ◆
          </div>

        </div>
      </div>
    `,

    // ------------------------------ 逻辑区域 ------------------------------
    setup() {
      const router = VueRouter.useRouter()

      // 表单实例引用
      const registerFormRef = Vue.ref(null)

      // 响应式表单数据
      const registerForm = Vue.ref({
        username: '',
        password: '',
        confirmPassword: ''
      })

      // 按钮加载状态
      const loading = Vue.ref(false)

      // ---------- 复用的图标组件 ----------
      const UserIcon = {
        template: `
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="12" cy="8" r="4" stroke="#9A9AB5" stroke-width="1.8"></circle>
            <path d="M4 20c0-4 4-6 8-6s8 2 8 6" stroke="#9A9AB5" stroke-width="1.8" stroke-linecap="round"></path>
          </svg>
        `
      }
      const LockIcon = {
        template: `
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="5" y="11" width="14" height="10" rx="2" stroke="#9A9AB5" stroke-width="1.8"></rect>
            <path d="M8 11V7C8 4.5 10 3 12 3C14 3 16 4.5 16 7V11" stroke="#9A9AB5" stroke-width="1.8" stroke-linecap="round"></path>
            <circle cx="12" cy="16" r="1.5" stroke="#9A9AB5" stroke-width="1.8" fill="#9A9AB5"></circle>
          </svg>
        `
      }

      // ---------- 自定义 validator：确认密码校验 ----------
      const validateConfirmPassword = (rule, value, callback) => {
        if (value !== registerForm.value.password) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      }

      // ---------- 自定义 validator：用户名存在性检查 ----------
      const validateUsernameExists = (rule, value, callback) => {
        const users = JSON.parse(localStorage.getItem('smarthome_users') || '[]')
        const exists = users.some(u => u.username === value.trim())
        if (exists) {
          callback(new Error('该用户名已被注册，请更换'))
        } else {
          callback()
        }
      }

      // Element Plus 表单校验规则
      const registerRules = {
        username: [
          { required: true, message: '请输入用户名', trigger: 'blur' },
          { min: 3, max: 20, message: '用户名长度为 3-20 个字符', trigger: 'blur' },
          { validator: validateUsernameExists, trigger: 'blur' }
        ],
        password: [
          { required: true, message: '请输入密码', trigger: 'blur' },
          { min: 6, max: 32, message: '密码长度为 6-32 位', trigger: 'blur' }
        ],
        confirmPassword: [
          { required: true, message: '请再次输入密码', trigger: 'blur' },
          { validator: validateConfirmPassword, trigger: 'blur' }
        ]
      }

      // ---------- 注册处理 ----------
      function handleRegister() {
        if (!registerFormRef.value) return

        registerFormRef.value.validate((valid) => {
          if (!valid) return

          loading.value = true

          setTimeout(() => {
            const users = JSON.parse(localStorage.getItem('smarthome_users') || '[]')
            users.push({
              username: registerForm.value.username.trim(),
              password: registerForm.value.password,
              createdAt: new Date().toLocaleString('zh-CN')
            })
            localStorage.setItem('smarthome_users', JSON.stringify(users))

            ElementPlus.ElMessage({
              type: 'success',
              message: '注册成功！即将跳转到登录页...',
              showClose: true
            })

            setTimeout(() => {
              router.push('/login')
            }, 1500)
          }, 600)
        })
      }

      // 跳转到登录页
      function goLogin() {
        router.push('/login')
      }

      return {
        registerFormRef,
        registerForm,
        registerRules,
        loading,
        UserIcon,
        LockIcon,
        handleRegister,
        goLogin
      }
    }
  }

  window.RegisterPage = RegisterPage
})()
