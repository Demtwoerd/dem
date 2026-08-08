(function() {
  const AuthLogin = {
    template: `
      <div class="auth-page">
        <!-- 背景装饰球 -->
        <div class="bg-orb orb-1"></div>
        <div class="bg-orb orb-2"></div>
        <div class="bg-orb orb-3"></div>
        <div class="bg-orb orb-4"></div>

        <!-- 主舞台 -->
        <div class="stage">
          <div :class="['auth-card', { 'signup-mode': !isLoginMode, 'mobile-mode': isMobile, 'show-register': !isLoginMode }]" id="authCard">

            <!-- 左侧：渐变侧边栏 -->
            <div class="auth-overlay">
              <div class="overlay-panel panel-left">
                <div class="overlay-icon">
                  <svg viewBox="0 0 32 32">
                    <circle cx="16" cy="16" r="12"/>
                    <circle cx="16" cy="16" r="8.5" opacity=".55"/>
                    <path d="M11 19v-3l5-3.5 5 3.5V19"/>
                    <path d="M13 19v-2.5h6v2.5"/>
                    <circle cx="16" cy="17" r="0.6" fill="currentColor" stroke="none"/>
                    <circle cx="16" cy="4" r="0.8" fill="currentColor" stroke="none"/>
                    <circle cx="16" cy="28" r="0.8" fill="currentColor" stroke="none" opacity=".7"/>
                    <circle cx="4" cy="16" r="0.8" fill="currentColor" stroke="none" opacity=".55"/>
                    <circle cx="28" cy="16" r="0.8" fill="currentColor" stroke="none" opacity=".55"/>
                  </svg>
                </div>
                <h2>{{ t('auth.welcome_back') }}</h2>
                <p>{{ t('auth.no_account_hint') }}</p>
                <button class="overlay-btn" @click="switchToRegister">{{ t('auth.btn_register') }}</button>
              </div>
              <div class="overlay-panel panel-right">
                <div class="overlay-icon">
                  <svg viewBox="0 0 32 32">
                    <circle cx="16" cy="16" r="12" opacity=".35"/>
                    <circle cx="16" cy="16" r="8.5" opacity=".55"/>
                    <circle cx="16" cy="16" r="4.8"/>
                    <path d="M16 15.3c-1-1.5-3-1.5-3.4.2-.4 1.7 2.4 3 3.4 3s3.8-1.3 3.4-3c-.4-1.7-2.4-1.7-3.4-.2z" fill="currentColor" stroke="none"/>
                    <circle cx="16" cy="3" r="0.8" fill="currentColor" stroke="none" opacity=".55"/>
                    <circle cx="16" cy="29" r="0.8" fill="currentColor" stroke="none" opacity=".55"/>
                    <circle cx="3" cy="16" r="0.8" fill="currentColor" stroke="none" opacity=".45"/>
                    <circle cx="29" cy="16" r="0.8" fill="currentColor" stroke="none" opacity=".45"/>
                    <circle cx="6" cy="6" r="0.6" fill="currentColor" stroke="none" opacity=".4"/>
                    <circle cx="26" cy="6" r="0.6" fill="currentColor" stroke="none" opacity=".4"/>
                    <circle cx="6" cy="26" r="0.6" fill="currentColor" stroke="none" opacity=".3"/>
                    <circle cx="26" cy="26" r="0.6" fill="currentColor" stroke="none" opacity=".3"/>
                  </svg>
                </div>
                <h2>{{ t('auth.ready_to_join') }}</h2>
                <p>{{ t('auth.have_account_hint') }}</p>
                <button class="overlay-btn" @click="switchToLogin">{{ t('auth.btn_login') }}</button>
              </div>
            </div>

            <!-- 右侧：表单区 -->
            <div class="auth-forms">
              <!-- 登录表单 -->
              <div :class="['form-panel', 'login', { 'active-form': isLoginMode }]">
                <h3>{{ t('auth.form_login_title') }}</h3>
                <p class="sub">{{ t('auth.form_login_sub') }}</p>

                <form @submit.prevent="handleLogin">
                  <label class="input-row">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
                      <circle cx="12" cy="8" r="3.5"/>
                      <path d="M5 20c1.2-3.5 3.5-5.5 7-5.5s5.8 2 7 5.5"/>
                      <circle cx="12" cy="8" r="0.8" fill="currentColor"/>
                    </svg>
                    <input type="text" v-model="loginForm.username" :placeholder="t('auth.hint_username')" required />
                  </label>
                  <div v-if="fieldErrors.login-username" class="auth-error-text">{{ fieldErrors['login-username'] }}</div>

                  <label class="input-row">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="4.5" y="10.5" width="15" height="10" rx="2"/>
                      <path d="M8 11V7.5a4 4 0 018 0V11"/>
                      <circle cx="12" cy="15.5" r="1.3"/>
                      <path d="M12 14v2"/>
                    </svg>
                    <input type="password" v-model="loginForm.password" :placeholder="t('auth.hint_password_login')" required />
                  </label>
                  <div v-if="fieldErrors['login-password']" class="auth-error-text">{{ fieldErrors['login-password'] }}</div>

                  <div class="form-extra">
                    <a href="javascript:;" @click="forgotPassword">{{ t('auth.forgot_password') }}</a>
                  </div>

                  <button class="primary-btn" type="submit" :disabled="isSubmitting">
                    {{ isSubmitting ? '...' : t('auth.btn_login_submit') }}
                  </button>
                </form>
              </div>

              <!-- 注册表单 -->
              <div :class="['form-panel', 'register', { 'active-form': !isLoginMode }]">
                <h3>{{ t('auth.form_register_title') }}</h3>
                <p class="sub">{{ t('auth.form_register_sub') }}</p>

                <form @submit.prevent="handleRegister">
                  <label class="input-row">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
                      <circle cx="12" cy="8" r="3.5"/>
                      <path d="M5 20c1.2-3.5 3.5-5.5 7-5.5s5.8 2 7 5.5"/>
                      <circle cx="12" cy="8" r="0.8" fill="currentColor"/>
                    </svg>
                    <input type="text" v-model="regForm.name" :placeholder="t('auth.hint_name')" required />
                  </label>
                  <div v-if="fieldErrors['reg-name']" class="auth-error-text">{{ fieldErrors['reg-name'] }}</div>

                  <label class="input-row">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="3" y="5" width="18" height="14" rx="2"/>
                      <path d="M3 9h18"/>
                      <path d="M7 13h4"/>
                    </svg>
                    <input type="text" v-model="regForm.username" :placeholder="t('auth.hint_username')" required />
                  </label>
                  <div v-if="fieldErrors['reg-username']" class="auth-error-text">{{ fieldErrors['reg-username'] }}</div>

                  <label class="input-row">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="4.5" y="10.5" width="15" height="10" rx="2"/>
                      <path d="M8 11V7.5a4 4 0 018 0V11"/>
                      <circle cx="12" cy="15.5" r="1.3"/>
                      <path d="M12 14v2"/>
                    </svg>
                    <input type="password" v-model="regForm.password" :placeholder="t('auth.hint_password')" required />
                  </label>
                  <div v-if="fieldErrors['reg-password']" class="auth-error-text">{{ fieldErrors['reg-password'] }}</div>

                  <label class="input-row">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="4.5" y="10.5" width="15" height="10" rx="2"/>
                      <path d="M8 11V7.5a4 4 0 018 0V11"/>
                      <path d="M10 15h2"/>
                      <path d="M12 15v3"/>
                      <path d="M12 15h2"/>
                      <circle cx="12" cy="15" r=".6" fill="currentColor"/>
                    </svg>
                    <input type="password" v-model="regForm.confirm" :placeholder="t('auth.hint_confirm_password')" required />
                  </label>
                  <div v-if="fieldErrors['reg-confirm']" class="auth-error-text">{{ fieldErrors['reg-confirm'] }}</div>

                  <button class="primary-btn" type="submit" :disabled="isSubmitting">
                    {{ isSubmitting ? '...' : t('auth.btn_register_submit') }}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>

        <!-- 页脚标语 -->
        <div class="footer-slogan"><span>{{ t('auth.brand_tagline') }}</span></div>

        <!-- 语言切换按钮 -->
        <div class="lang-switcher-auth">
          <button class="lang-btn-auth" @click="toggleLang">
            <span class="lang-icon-auth">
              <svg viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.6"/>
                <path d="M2 12h20" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                <path d="M12 2c2.5 3 4 6.5 4 10s-1.5 7-4 10c-2.5-3-4-6.5-4-10s1.5-7 4-10z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>
                <path d="M5 7l4 3M19 7l-4 3M5 17l4-3M19 17l-4-3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
              </svg>
            </span>
            <span class="lang-label-auth">{{ langBtnLabel }}</span>
            <span class="lang-indicator-auth"></span>
          </button>
        </div>
      </div>
    `,
    setup() {
      const router = VueRouter.useRouter()

      function t(key, params) { return window.I18N ? window.I18N.t(key, params) : key }

      const isLoginMode = Vue.ref(true)
      const isMobile = Vue.ref(false)
      const isSubmitting = Vue.ref(false)
      const fieldErrors = Vue.ref({})

      const loginForm = Vue.reactive({ username: '', password: '' })
      const regForm = Vue.reactive({ name: '', username: '', password: '', confirm: '' })

      const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/
      const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[A-Za-z0-9_!@#$%^&*]{8,32}$/
      const NAME_RE = /^[\u4e00-\u9fa5A-Za-z0-9_\- ]{1,20}$/

      const langBtnLabel = Vue.computed(() => {
        const cur = window.I18N ? window.I18N.getLocale() : 'zh-CN'
        return cur === 'zh-CN' ? 'English' : '简体中文'
      })

      function switchToLogin() {
        isLoginMode.value = true
        fieldErrors.value = {}
      }

      function switchToRegister() {
        isLoginMode.value = false
        fieldErrors.value = {}
      }

      function clearFieldError(fieldName) {
        delete fieldErrors.value[fieldName]
      }

      function forgotPassword() {
        alert(t('auth.forgot_password'))
      }

      function toggleLang() {
        if (!window.I18N) return
        const cur = window.I18N.getLocale()
        window.I18N.setLocale(cur === 'zh-CN' ? 'en-US' : 'zh-CN')
      }

      function writeSession(token, timestamp, username, name) {
        try {
          localStorage.setItem('smarthome_token', token)
          localStorage.setItem('smarthome_timestamp', String(timestamp))
          localStorage.setItem('smarthome_username', username)
          localStorage.setItem('smarthome_name', name)
        } catch (e) {
          console.warn('保存登录态失败', e)
          alert(t('auth.error_storage_failed'))
        }
      }

      async function handleLogin() {
        clearFieldError('login-username')
        clearFieldError('login-password')

        const username = (loginForm.username || '').trim()
        const password = (loginForm.password || '').trim()

        if (!username) { fieldErrors.value['login-username'] = t('auth.error_empty_username'); return }
        if (!USERNAME_RE.test(username)) { fieldErrors.value['login-username'] = t('auth.error_invalid_username'); return }
        if (!password) { fieldErrors.value['login-password'] = t('auth.error_empty_password'); return }
        if (password.length < 8) { fieldErrors.value['login-password'] = t('auth.error_password_length'); return }

        isSubmitting.value = true
        try {
          const passwordHash = await window.SmartHomeCrypto.hashPassword(username, password)
          const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password: passwordHash })
          })
          const data = await response.json()
          if (!data.success) {
            if (data.message === '密码错误' || response.status === 401) {
              fieldErrors.value['login-password'] = t('auth.error_wrong_password')
            } else if (data.message === '用户不存在' || response.status === 404) {
              fieldErrors.value['login-username'] = t('auth.error_user_not_found')
            } else {
              alert(data.message)
            }
            return
          }
          writeSession(data.token, data.timestamp, data.username, data.name)
          console.log('[登录] 会话创建成功')
          router.push('/')
        } catch (e) {
          console.error('[登录] 请求失败', e)
          alert('网络错误：' + e.message)
        } finally {
          isSubmitting.value = false
        }
      }

      async function handleRegister() {
        clearFieldError('reg-name')
        clearFieldError('reg-username')
        clearFieldError('reg-password')
        clearFieldError('reg-confirm')

        const name = (regForm.name || '').trim()
        const username = (regForm.username || '').trim()
        const password = (regForm.password || '').trim()
        const confirm = (regForm.confirm || '').trim()

        if (!name) { fieldErrors.value['reg-name'] = t('auth.error_empty_name'); return }
        if (!NAME_RE.test(name)) { fieldErrors.value['reg-name'] = t('auth.error_invalid_name'); return }
        if (!username) { fieldErrors.value['reg-username'] = t('auth.error_empty_username'); return }
        if (!USERNAME_RE.test(username)) { fieldErrors.value['reg-username'] = t('auth.error_invalid_username'); return }
        if (!password) { fieldErrors.value['reg-password'] = t('auth.error_empty_password'); return }
        if (!PASSWORD_RE.test(password)) { fieldErrors.value['reg-password'] = t('auth.error_invalid_password'); return }
        if (!confirm) { fieldErrors.value['reg-confirm'] = t('auth.error_empty_confirm'); return }
        if (password !== confirm) { fieldErrors.value['reg-confirm'] = t('auth.error_password_mismatch'); return }

        isSubmitting.value = true
        try {
          const passwordHash = await window.SmartHomeCrypto.hashPassword(username, password)
          const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, username, password: passwordHash })
          })
          const data = await response.json()
          if (!data.success) {
            if (data.message === '用户名已存在' || response.status === 409) {
              fieldErrors.value['reg-username'] = t('auth.error_user_exists')
            } else {
              alert(data.message)
            }
            return
          }
          writeSession(data.token, data.timestamp, data.username, data.name)
          console.log('[注册] 会话创建成功')
          router.push('/')
        } catch (e) {
          console.error('[注册] 请求失败', e)
          alert('网络错误：' + e.message)
        } finally {
          isSubmitting.value = false
        }
      }

      function adjustResponsive() {
        isMobile.value = window.innerWidth < 900
      }

      Vue.onMounted(() => {
        adjustResponsive()
        window.addEventListener('resize', adjustResponsive)
      })

      Vue.onBeforeUnmount(() => {
        window.removeEventListener('resize', adjustResponsive)
      })

      return {
        t,
        isLoginMode,
        isMobile,
        isSubmitting,
        loginForm,
        regForm,
        fieldErrors,
        langBtnLabel,
        switchToLogin,
        switchToRegister,
        handleLogin,
        handleRegister,
        toggleLang,
        forgotPassword
      }
    }
  }
  window.AuthLogin = AuthLogin
})()
