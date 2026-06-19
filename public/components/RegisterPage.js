/**
 * ============================================================
 *  RegisterPage 注册页面组件（Soft Periwinkle + Peach Fuzz 色卡统一）
 * ============================================================
 *
 * 设计风格（严格限定色卡：Soft Periwinkle / Periwinkle / Peach Fuzz / Antique White / Classic White）：
 * - 与 LoginPage 完全一致的结构（背景 / 主卡片 / 4 气泡 / 表单 / 底部标语）
 * - 仅表单字段不同：用户名 / 手机号 / 密码 / 确认密码
 *
 * 主要功能：
 * - 表单校验：用户名长度 / 用户名存在性 / 手机号格式 / 密码长度 / 两次密码一致
 * - 注册成功跳转到 /login
 * - 「已有账号？返回登录」跳转链接
 *
 * 技术栈：Vue3 Composition API + Element Plus + Vue Router
 * ============================================================
 */

(function() {
  const RegisterPage = {
    // ------------------------------ 模板区域 ------------------------------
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

          <!-- 悬浮气泡装饰层：4 个气泡（与登录页完全一致：门禁/温湿度/燃气/安防监控） -->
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

          <!-- 顶层：品牌头部（居中）-->
          <div class="brand-header">
            <div class="brand-big-logo">
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 3L3 11V21H21V11L12 3Z" stroke="#8E94D2" stroke-width="1.4" stroke-linejoin="round" fill="rgba(216, 216, 240, 0.2)"/>
                <path d="M9 21V13H15V21" stroke="#E0A888" stroke-width="1.4" stroke-linejoin="round"/>
                <circle cx="12" cy="17" r="0.8" fill="#E0A888"/>
              </svg>
            </div>
            <h1 class="brand-main-title">账号注册</h1>
            <p class="brand-subtitle">创建账号，开启智慧温暖家居生活</p>
          </div>

          <!-- 中层核心：注册表单区域（居中，Antique White 奶米白输入框）-->
          <div class="form-content">
            <div class="form-area">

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

                <el-form-item prop="phone" label="手机号">
                  <el-input
                    v-model="registerForm.phone"
                    placeholder="请输入手机号"
                    size="large"
                    class="warm-input"
                    :prefix-icon="PhoneIcon"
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
      const router = VueRouter.useRouter()

      // 表单实例引用
      const registerFormRef = Vue.ref(null)

      // 响应式表单数据（新增手机号字段）
      const registerForm = Vue.ref({
        username: '',
        phone: '',
        password: '',
        confirmPassword: ''
      })

      // 按钮加载状态
      const loading = Vue.ref(false)

      // ---------- 图标组件（色卡冷色：#9D9DC8 深 Periwinkle）----------
      const UserIcon = {
        template: `
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="12" cy="8" r="4" stroke="#9D9DC8" stroke-width="1.6"></circle>
            <path d="M4 20c0-4 4-6 8-6s8 2 8 6" stroke="#9D9DC8" stroke-width="1.6" stroke-linecap="round"></path>
          </svg>
        `
      }
      const PhoneIcon = {
        template: `
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="6.5" y="3.5" width="11" height="17" rx="2" stroke="#9D9DC8" stroke-width="1.6"/>
            <path d="M10 18L14 18" stroke="#9D9DC8" stroke-width="1.6" stroke-linecap="round"/>
          </svg>
        `
      }
      const LockIcon = {
        template: `
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="5" y="11" width="14" height="10" rx="2" stroke="#9D9DC8" stroke-width="1.6"></rect>
            <path d="M8 11V7C8 4.8 9.8 3 12 3C14.2 3 16 4.8 16 7V11" stroke="#9D9DC8" stroke-width="1.6" stroke-linecap="round"></path>
            <circle cx="12" cy="16" r="1.3" stroke="#9D9DC8" stroke-width="1.6" fill="rgba(184, 181, 224, 0.25)"></circle>
          </svg>
        `
      }

      // ---------- 自定义 validator ----------
      const validateConfirmPassword = (rule, value, callback) => {
        if (value !== registerForm.value.password) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      }

      const validateUsernameExists = (rule, value, callback) => {
        const users = JSON.parse(localStorage.getItem('smarthome_users') || '[]')
        const exists = users.some(u => u.username === (value || '').trim())
        if (exists) {
          callback(new Error('该用户名已被注册，请更换'))
        } else {
          callback()
        }
      }

      const validatePhone = (rule, value, callback) => {
        if (!value) return callback()
        if (!/^1[3-9]\d{9}$/.test(String(value).trim())) {
          callback(new Error('请输入正确的手机号'))
        } else {
          callback()
        }
      }

      // ---------- 表单校验规则 ----------
      const registerRules = {
        username: [
          { required: true, message: '请输入用户名', trigger: 'blur' },
          { min: 2, max: 20, message: '用户名长度为 2-20 个字符', trigger: 'blur' },
          { validator: validateUsernameExists, trigger: 'blur' }
        ],
        phone: [
          { required: true, message: '请输入手机号', trigger: 'blur' },
          { validator: validatePhone, trigger: 'blur' }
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
              phone: registerForm.value.phone.trim(),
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

      function goLogin() {
        router.push('/login')
      }

      return {
        registerFormRef,
        registerForm,
        registerRules,
        loading,
        UserIcon,
        PhoneIcon,
        LockIcon,
        handleRegister,
        goLogin
      }
    }
  }

  window.RegisterPage = RegisterPage
})()
