class WebSocketService {
  constructor() {
    this.ws = null
    this.listeners = new Map()
    this.reconnectTimer = null
    this.isConnecting = false
    this.stateCache = {}
  }

  connect() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return
    }

    if (this.isConnecting) {
      return
    }

    this.isConnecting = true
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${protocol}//${window.location.host}`

    this.ws = new WebSocket(wsUrl)

    this.ws.onopen = () => {
      this.isConnecting = false
      console.log('[WebSocketService] 连接成功')
      this.notify('open')
    }

    this.ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data)
        if (msg.type === 'state-change') {
          Object.assign(this.stateCache, msg.data)
          this.notify('state-updated', msg)
        }
        this.notify('message', msg)
      } catch (e) {
        console.error('[WebSocketService] 消息解析失败:', e)
      }
    }

    this.ws.onclose = () => {
      this.isConnecting = false
      console.log('[WebSocketService] 连接断开，5秒后重连...')
      this.notify('close')
      this.reconnectTimer = setTimeout(() => this.connect(), 5000)
    }

    this.ws.onerror = (err) => {
      this.isConnecting = false
      console.error('[WebSocketService] 错误:', err)
      this.notify('error', err)
    }
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.isConnecting = false
  }

  send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data))
      return true
    }
    console.error('[WebSocketService] 无法发送消息：连接未就绪')
    return false
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, [])
    }
    this.listeners.get(event).push(callback)
  }

  off(event, callback) {
    const callbacks = this.listeners.get(event)
    if (callbacks) {
      const index = callbacks.indexOf(callback)
      if (index !== -1) {
        callbacks.splice(index, 1)
      }
    }
  }

  notify(event, data) {
    const callbacks = this.listeners.get(event)
    if (callbacks) {
      callbacks.forEach(cb => {
        try {
          cb(data)
        } catch (e) {
          console.error('[WebSocketService] 通知回调失败:', e)
        }
      })
    }
  }

  isOpen() {
    return this.ws && this.ws.readyState === WebSocket.OPEN
  }
}

const webSocketService = new WebSocketService()

if (typeof window !== 'undefined') {
  window.webSocketService = webSocketService
}