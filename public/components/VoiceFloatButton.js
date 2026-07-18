const VoiceFloatButton = Vue.defineComponent({
  template: `
    <div class="voice-float-wrapper">
      <div 
        ref="btnRef"
        class="voice-float-btn"
        :class="{ 'recording': isRecording, 'error': hasError, 'dragging': isDragging }"
        @click="handleClick"
      >
        <div class="voice-icon">
          <svg v-if="!isRecording" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
            <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
            <line x1="12" y1="19" x2="12" y2="23"/>
            <line x1="8" y1="23" x2="16" y2="23"/>
          </svg>
          <svg v-else xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="1" y="5" width="22" height="14" rx="2"/>
          </svg>
        </div>
        <div v-if="isRecording" class="voice-waves">
          <span class="wave wave-1"></span>
          <span class="wave wave-2"></span>
          <span class="wave wave-3"></span>
        </div>
      </div>

      <div v-if="showResult" class="voice-result-panel">
        <div class="result-header">
          <div class="result-title">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            <span>{{ isRecording ? '正在听...' : '语音指令' }}</span>
          </div>
          <button class="close-btn" @click="closeResult">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        
        <div v-if="recognizedText" class="result-text">
          <div class="text-label-row">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
              <line x1="12" y1="19" x2="12" y2="23"/>
              <line x1="8" y1="23" x2="16" y2="23"/>
            </svg>
            <span class="text-label">我听到你说：</span>
          </div>
          <div class="text-content">{{ recognizedText }}</div>
        </div>
        
        <div v-if="intentResult" class="result-intent">
          <span class="intent-label">指令解析：</span>
          <span class="intent-content">
            <span v-if="intentResult.intent" class="intent-tag" :class="intentResult.intent">
              {{ getIntentLabel(intentResult) }}
            </span>
            <span v-else class="intent-tag unknown">未识别指令</span>
          </span>
        </div>
        
        <div v-if="hasError" class="result-error">
          <span class="error-icon">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </span>
          <span class="error-text" v-html="errorMessage"></span>
        </div>
        
        <div v-if="sendResult" class="result-send" :class="{ sending: sendSuccess === null, success: sendSuccess === true, error: sendSuccess === false }">
          <span class="send-icon">
            <svg v-if="sendSuccess === null" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="3" fill="currentColor" fill-opacity="0.2"></circle>
              <path d="M12 1 v6 m0 6 v6 M1 v12 h6 m6 0 h6 M23 12 h-6 m0-6 h-6" stroke-linecap="round"></path>
            </svg>
            <svg v-else-if="sendSuccess === true" viewBox="0 0 24 24" width="22" height="22" fill="none">
              <defs>
                <linearGradient id="voice-success-g" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" style="stop-color:#7A84C0"></stop>
                  <stop offset="100%" style="stop-color:#5A64B0"></stop>
                </linearGradient>
              </defs>
              <path d="M12 2 L21 6 v6 c0 5 -4 9 -9 10 C7 21 3 17 3 12 V6 Z" fill="url(#voice-success-g)" fill-opacity="0.22" stroke="url(#voice-success-g)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path>
              <polyline points="7.5 12.5 11 16 17 9.5" fill="none" stroke="#5A64B0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"></polyline>
            </svg>
            <svg v-else viewBox="0 0 24 24" width="22" height="22" fill="none">
              <path d="M12 3 L22 20 H2 Z" fill="#E8A594" fill-opacity="0.28" stroke="#E8A594" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path>
              <line x1="12" y1="9" x2="12" y2="14" stroke="#C97A5A" stroke-width="2.2" stroke-linecap="round"></line>
              <circle cx="12" cy="17" r="1.2" fill="#C97A5A"></circle>
            </svg>
          </span>
          <span class="send-text">{{ sendResult }}</span>
        </div>
        
        <div v-if="healthReply" class="result-health">
          <span class="health-icon">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 21a9 9 0 0 0 9-9H3a9 9 0 0 0 9 9z"/>
              <path d="M9 12l2 2 4-4"/>
            </svg>
          </span>
          <span class="health-text">{{ healthReply }}</span>
        </div>

        <div v-if="isRecording" class="recording-tip">
          <span class="tip-icon">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
              <line x1="12" y1="19" x2="12" y2="23"/>
              <line x1="8" y1="23" x2="16" y2="23"/>
            </svg>
          </span>
          <span>正在录音，请说话...</span>
        </div>
        
        <div v-if="!isRecording && !recognizedText && !hasError" class="processing-tip">
          <span class="tip-icon">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <polyline points="12 6 12 12 16 14"/>
            </svg>
          </span>
          <span>正在识别中...</span>
        </div>
      </div>
    </div>
  `,
  data() {
    return {
      isRecording: false,
      showResult: false,
      recognizedText: '',
      intentResult: null,
      hasError: false,
      errorMessage: '',
      healthReply: '',
      sendResult: '',
      sendSuccess: false,
      mediaRecorder: null,
      audioChunks: [],
      ws: null,
      dragOffsetX: 0,
      dragOffsetY: 0,
      isDragging: false,
      btnRef: null,
      messageListener: null
    }
  },
  mounted() {
    this.connectWebSocket()
    this.$nextTick(() => {
      this.setupDrag()
    })
  },
  
  beforeUnmount() {
    if (this.mediaRecorder) {
      this.mediaRecorder.stop()
    }
    if (this.messageListener && window.webSocketService) {
      window.webSocketService.off('message', this.messageListener)
      console.log('[语音按钮] WebSocket 监听器已注销')
    }
  },
  methods: {
    connectWebSocket() {
      window.webSocketService.connect()
      this.messageListener = (data) => {
        console.log('[语音按钮] 收到消息:', data)
        if (data.type === 'voice-result') {
          this.handleVoiceResult(data)
        }
      }
      window.webSocketService.on('message', this.messageListener)
      console.log('[语音按钮] WebSocket 服务已连接')
    },
    
    setupDrag() {
      const btn = document.querySelector('.voice-float-btn')
      if (!btn) return
      
      btn.addEventListener('mousedown', this.onMouseDownNative)
      btn.addEventListener('touchstart', this.onTouchStartNative, { passive: false })
    },
    
    onMouseDownNative(e) {
      const btn = e.currentTarget
      const rect = btn.getBoundingClientRect()
      
      btn.style.right = 'auto'
      btn.style.bottom = 'auto'
      btn.style.left = rect.left + 'px'
      btn.style.top = rect.top + 'px'
      
      const offsetX = e.clientX - rect.left
      const offsetY = e.clientY - rect.top
      
      const onMouseMove = (ev) => {
        let x = ev.clientX - offsetX
        let y = ev.clientY - offsetY
        x = Math.max(16, Math.min(window.innerWidth - 64 - 16, x))
        y = Math.max(16, Math.min(window.innerHeight - 64 - 16, y))
        btn.style.left = x + 'px'
        btn.style.top = y + 'px'
        
        this.updatePanelPosition(x, y)
      }
      
      const onMouseUp = () => {
        document.removeEventListener('mousemove', onMouseMove)
        document.removeEventListener('mouseup', onMouseUp)
      }
      
      document.addEventListener('mousemove', onMouseMove)
      document.addEventListener('mouseup', onMouseUp)
    },
    
    onTouchStartNative(e) {
      e.preventDefault()
      const touch = e.touches[0]
      const btn = e.currentTarget
      const rect = btn.getBoundingClientRect()
      
      btn.style.right = 'auto'
      btn.style.bottom = 'auto'
      btn.style.left = rect.left + 'px'
      btn.style.top = rect.top + 'px'
      
      const offsetX = touch.clientX - rect.left
      const offsetY = touch.clientY - rect.top
      
      const onTouchMove = (ev) => {
        ev.preventDefault()
        const t = ev.touches[0]
        let x = t.clientX - offsetX
        let y = t.clientY - offsetY
        x = Math.max(16, Math.min(window.innerWidth - 64 - 16, x))
        y = Math.max(16, Math.min(window.innerHeight - 64 - 16, y))
        btn.style.left = x + 'px'
        btn.style.top = y + 'px'
        
        this.updatePanelPosition(x, y)
      }
      
      const onTouchEnd = () => {
        document.removeEventListener('touchmove', onTouchMove)
        document.removeEventListener('touchend', onTouchEnd)
      }
      
      document.addEventListener('touchmove', onTouchMove, { passive: false })
      document.addEventListener('touchend', onTouchEnd)
    },
    
    updatePanelPosition(btnX, btnY) {
      const panel = document.querySelector('.voice-result-panel')
      if (!panel) return
      
      panel.style.position = 'fixed'
      
      const panelWidth = panel.offsetWidth
      const panelHeight = panel.offsetHeight
      const btnWidth = 64
      
      let panelX = btnX - panelWidth - 16
      let panelY = btnY + (btnWidth - panelHeight) / 2
      
      if (panelX < 16) {
        panelX = btnX + btnWidth + 16
      }
      
      panelY = Math.max(16, Math.min(window.innerHeight - panelHeight - 16, panelY))
      
      panel.style.left = panelX + 'px'
      panel.style.top = panelY + 'px'
      panel.style.right = 'auto'
      panel.style.bottom = 'auto'
    },
    
    positionResultPanel() {
      const btn = document.querySelector('.voice-float-btn')
      if (!btn) return
      
      const rect = btn.getBoundingClientRect()
      let btnX = rect.left
      let btnY = rect.top
      
      const panel = document.querySelector('.voice-result-panel')
      if (!panel) return
      
      panel.style.position = 'fixed'
      
      const panelWidth = panel.offsetWidth
      const panelHeight = panel.offsetHeight
      const btnWidth = 64
      
      let panelX = btnX - panelWidth - 16
      let panelY = btnY + (btnWidth - panelHeight) / 2
      
      if (panelX < 16) {
        panelX = btnX + btnWidth + 16
      }
      
      panelY = Math.max(16, Math.min(window.innerHeight - panelHeight - 16, panelY))
      
      panel.style.left = panelX + 'px'
      panel.style.top = panelY + 'px'
      panel.style.right = 'auto'
      panel.style.bottom = 'auto'
    },
    
    startDrag(e) {
      const btn = e.currentTarget
      const rect = btn.getBoundingClientRect()
      
      btn.style.right = 'auto'
      btn.style.bottom = 'auto'
      btn.style.left = rect.left + 'px'
      btn.style.top = rect.top + 'px'
      
      this.dragOffsetX = e.clientX - rect.left
      this.dragOffsetY = e.clientY - rect.top
      
      document.addEventListener('mousemove', this.onDrag)
      document.addEventListener('mouseup', this.stopDrag)
    },
    
    handleTouchStart(e) {
      const touch = e.touches[0]
      const btn = e.currentTarget
      const rect = btn.getBoundingClientRect()
      
      btn.style.right = 'auto'
      btn.style.bottom = 'auto'
      btn.style.left = rect.left + 'px'
      btn.style.top = rect.top + 'px'
      
      this.dragOffsetX = touch.clientX - rect.left
      this.dragOffsetY = touch.clientY - rect.top
      
      document.addEventListener('touchmove', this.onTouchDrag, { passive: false })
      document.addEventListener('touchend', this.stopDrag)
    },
    
    onDrag(e) {
      this.isDragging = true
      let x = e.clientX - this.dragOffsetX
      let y = e.clientY - this.dragOffsetY
      this.updatePosition(x, y)
    },
    
    onTouchDrag(e) {
      e.preventDefault()
      this.isDragging = true
      const touch = e.touches[0]
      let x = touch.clientX - this.dragOffsetX
      let y = touch.clientY - this.dragOffsetY
      this.updatePosition(x, y)
    },
    
    updatePosition(x, y) {
      const btnWidth = 64
      const btnHeight = 64
      
      x = Math.max(16, Math.min(window.innerWidth - btnWidth - 16, x))
      y = Math.max(16, Math.min(window.innerHeight - btnHeight - 16, y))
      
      const btn = document.querySelector('.voice-float-btn')
      if (btn) {
        btn.style.left = x + 'px'
        btn.style.top = y + 'px'
      }
    },
    
    stopDrag() {
      this.isDragging = false
      document.removeEventListener('mousemove', this.onDrag)
      document.removeEventListener('mouseup', this.stopDrag)
      document.removeEventListener('touchmove', this.onTouchDrag)
      document.removeEventListener('touchend', this.stopDrag)
    },
    
    handleClick() {
      if (!this.isDragging) {
        this.toggleRecording()
      }
    },
    
    async toggleRecording() {
      if (this.isRecording) {
        this.stopRecording()
      } else {
        await this.startRecording()
      }
    },
    
    async startRecording() {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('浏览器不支持麦克风访问')
        }
        
        const stream = await navigator.mediaDevices.getUserMedia({ 
          audio: {
            sampleRate: 16000,
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true
          } 
        })
        
        this.mediaRecorder = new MediaRecorder(stream)
        this.audioChunks = []
        
        this.mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            this.audioChunks.push(event.data)
          }
        }
        
        this.mediaRecorder.onstop = () => {
          this.processAudio()
          stream.getTracks().forEach(track => track.stop())
        }
        
        this.mediaRecorder.start()
        this.isRecording = true
        this.showResult = true
        this.recognizedText = ''
        this.intentResult = null
        this.hasError = false
        this.errorMessage = ''
        
        this.$nextTick(() => {
          this.positionResultPanel()
        })
        
        console.log('[语音按钮] 开始录音')
      } catch (e) {
        console.error('[语音按钮] 无法访问麦克风:', e)
        this.hasError = true
        
        if (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError') {
          this.errorMessage = '麦克风权限被拒绝，请在浏览器地址栏点击<svg class="inline-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>图标，将麦克风权限设置为"允许"'
        } else if (e.name === 'NotFoundError' || e.name === 'DevicesNotFoundError') {
          this.errorMessage = '未检测到麦克风设备，请检查设备连接'
        } else if (e.name === 'NotReadableError') {
          this.errorMessage = '麦克风被其他应用占用，请先关闭其他使用麦克风的程序'
        } else {
          this.errorMessage = e.message || '无法访问麦克风，请检查权限设置'
        }
        
        this.showResult = true
        
        this.$nextTick(() => {
          this.positionResultPanel()
        })
      }
    },
    
    stopRecording() {
      if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
        this.mediaRecorder.stop()
        this.isRecording = false
        console.log('[语音按钮] 停止录音')
      }
    },
    
    async processAudio() {
      const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' })
      
      try {
        const arrayBuffer = await audioBlob.arrayBuffer()
        const wavBuffer = await this.webmToWav(arrayBuffer)
        const base64Audio = this.arrayBufferToBase64(wavBuffer)
        const username = localStorage.getItem('smarthome_username') || 'guest'
        
        const message = {
          type: 'voice',
          audio: base64Audio,
          username: username
        }
        
        const success = window.webSocketService.send(message)
        if (success) {
          console.log('[语音按钮] 已发送语音数据')
        } else {
          throw new Error('WebSocket 连接未就绪')
        }
      } catch (e) {
        console.error('[语音按钮] 处理音频失败:', e)
        this.hasError = true
        this.errorMessage = e.message || '发送语音失败'
      }
    },
    
    async webmToWav(arrayBuffer) {
      const targetSampleRate = 16000
      const targetChannels = 1
      
      const audioContext = new (window.AudioContext || window.webkitAudioContext)()
      let audioBuffer = await audioContext.decodeAudioData(arrayBuffer)
      
      if (audioBuffer.sampleRate !== targetSampleRate || audioBuffer.numberOfChannels !== targetChannels) {
        const offlineCtx = new OfflineAudioContext(
          targetChannels,
          audioBuffer.length * targetSampleRate / audioBuffer.sampleRate,
          targetSampleRate
        )
        
        const source = offlineCtx.createBufferSource()
        source.buffer = audioBuffer
        
        if (audioBuffer.numberOfChannels > targetChannels) {
          const merger = offlineCtx.createChannelMerger(targetChannels)
          for (let i = 0; i < audioBuffer.numberOfChannels; i++) {
            source.connect(merger, i, i % targetChannels)
          }
          merger.connect(offlineCtx.destination)
        } else {
          source.connect(offlineCtx.destination)
        }
        
        source.start()
        audioBuffer = await offlineCtx.startRendering()
      }
      
      const sampleRate = audioBuffer.sampleRate
      const channels = audioBuffer.numberOfChannels
      const length = audioBuffer.length * channels * 2 + 44
      const buffer = new ArrayBuffer(length)
      const view = new DataView(buffer)
      
      const writeString = (offset, string) => {
        for (let i = 0; i < string.length; i++) {
          view.setUint8(offset + i, string.charCodeAt(i))
        }
      }
      
      writeString(0, 'RIFF')
      view.setUint32(4, length - 8, true)
      writeString(8, 'WAVE')
      writeString(12, 'fmt ')
      view.setUint32(16, 16, true)
      view.setUint16(20, 1, true)
      view.setUint16(22, channels, true)
      view.setUint32(24, sampleRate, true)
      view.setUint32(28, sampleRate * 2 * channels, true)
      view.setUint16(32, channels * 2, true)
      view.setUint16(34, 16, true)
      writeString(36, 'data')
      view.setUint32(40, length - 44, true)
      
      const dataOffset = 44
      const dataLength = length - 44
      const int16View = new Int16Array(buffer, dataOffset, dataLength / 2)
      
      let index = 0
      for (let i = 0; i < audioBuffer.length; i++) {
        for (let channel = 0; channel < channels; channel++) {
          const sample = audioBuffer.getChannelData(channel)[i]
          const clamped = Math.max(-1, Math.min(1, sample))
          int16View[index++] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7FFF
        }
      }
      
      audioContext.close()
      return buffer
    },
    
    arrayBufferToBase64(buffer) {
      const bytes = new Uint8Array(buffer)
      const chunkSize = 8192
      let binary = ''
      
      for (let i = 0; i < bytes.length; i += chunkSize) {
        const chunk = bytes.subarray(i, i + chunkSize)
        binary += String.fromCharCode.apply(null, chunk)
      }
      
      return window.btoa(binary)
    },
    
    handleVoiceResult(data) {
      this.recognizedText = data.text || ''
      this.intentResult = data.intent || null
      this.hasError = false
      this.errorMessage = ''
      
      if (data.healthReply) {
        this.healthReply = data.healthReply
        this.speak(data.healthReply)
      }
      
      if (data.status) {
        switch (data.status) {
          case 'sending':
            this.sendResult = data.message || '正在发送命令...'
            this.sendSuccess = null
            break
          case 'success':
            this.sendResult = data.message || '命令发送成功'
            this.sendSuccess = true
            break
          case 'timeout':
            this.sendResult = data.message || '请求超时，请重试'
            this.sendSuccess = false
            break
          case 'error':
            this.sendResult = data.message || '连接失败，请重试'
            this.sendSuccess = false
            break
          default:
            this.sendResult = data.message || '未知状态'
            this.sendSuccess = false
        }
      } else if (data.success !== undefined) {
        if (data.success) {
          if (data.message) {
            this.sendResult = data.message
            this.sendSuccess = true
          } else if (this.intentResult && this.intentResult.intent) {
            this.sendResult = `指令已执行: ${this.getIntentLabel(this.intentResult)}`
            this.sendSuccess = true
          } else if (this.recognizedText && !this.intentResult?.intent) {
            this.sendResult = `已识别: "${this.recognizedText}"，但未匹配到指令`
            this.sendSuccess = false
          }
        } else {
          this.hasError = true
          this.errorMessage = data.error || data.message || '识别失败，请重试'
          this.sendResult = data.error || data.message || '识别失败，请重试'
          this.sendSuccess = false
        }
      } else {
        if (this.recognizedText && !this.intentResult?.intent) {
          this.sendResult = `已识别: "${this.recognizedText}"，但未匹配到指令`
          this.sendSuccess = false
        }
      }
      
      setTimeout(() => {
        this.closeResult()
      }, 5000)
    },
    
    speak(text) {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.lang = 'zh-CN'
        utterance.rate = 1
        utterance.pitch = 1
        utterance.volume = 1
        window.speechSynthesis.speak(utterance)
        console.log('[语音按钮] 语音播报:', text)
      } else {
        console.log('[语音按钮] 浏览器不支持语音合成')
      }
    },
    
    getIntentLabel(intent) {
      if (!intent.intent) return '未知指令'
      
      const labels = {
        'control': {
          'ac': '空调控制',
          'light': '灯光控制',
          'door': '门禁控制'
        },
        'door-control': '门禁控制',
        'mode': {
          'sleep': '睡眠模式',
          'leave': '离家模式',
          'home': '回家模式',
          'wake': '起床模式',
          'eco': '节能模式',
          'guest': '会客模式'
        }
      }
      
      if (labels[intent.intent]) {
        if (intent.module && labels[intent.intent][intent.module]) {
          return labels[intent.intent][intent.module]
        }
        if (intent.mode && labels[intent.intent][intent.mode]) {
          return labels[intent.intent][intent.mode]
        }
        return labels[intent.intent]
      }
      
      return intent.intent
    },
    
    closeResult() {
      this.showResult = false
      this.isRecording = false
      this.recognizedText = ''
      this.intentResult = null
      this.hasError = false
      this.errorMessage = ''
    },
    
    showToast(message) {
      if (window.$message) {
        window.$message.success(message)
      }
    }
  }
})