class DeviceStateService {
  constructor() {
    this.states = new Map()
    this.listeners = new Map()
    this.init()
  }

  init() {
    const moduleIds = ['temp-humidity', 'gas', 'light', 'door', 'ac', 'scene']
    moduleIds.forEach(id => {
      this.states.set(id, {
        online: false,
        data: null
      })
    })
  }

  getState(moduleId) {
    return this.states.get(moduleId) || { online: false, data: null }
  }

  getOnline(moduleId) {
    const state = this.states.get(moduleId)
    return state ? state.online : false
  }

  setOnline(moduleId, online) {
    const state = this.states.get(moduleId)
    if (state && state.online !== online) {
      state.online = online
      this.notify(moduleId, 'online', online)
    }
  }

  setData(moduleId, data) {
    const state = this.states.get(moduleId)
    if (state) {
      state.data = data
      this.notify(moduleId, 'data', data)
    }
  }

  updateFromStatus(statusData) {
    for (const [moduleId, status] of Object.entries(statusData)) {
      if (this.states.has(moduleId)) {
        this.setOnline(moduleId, status.online)
        this.setData(moduleId, status)
      }
    }
  }

  on(moduleId, event, callback) {
    const key = `${moduleId}:${event}`
    if (!this.listeners.has(key)) {
      this.listeners.set(key, [])
    }
    this.listeners.get(key).push(callback)
  }

  off(moduleId, event, callback) {
    const key = `${moduleId}:${event}`
    const callbacks = this.listeners.get(key)
    if (callbacks) {
      const index = callbacks.indexOf(callback)
      if (index !== -1) {
        callbacks.splice(index, 1)
      }
    }
  }

  notify(moduleId, event, data) {
    const key = `${moduleId}:${event}`
    const callbacks = this.listeners.get(key)
    if (callbacks) {
      callbacks.forEach(cb => {
        try {
          cb(data)
        } catch (e) {
          console.error('[DeviceStateService] 通知回调失败:', e)
        }
      })
    }
  }
}

const deviceStateService = new DeviceStateService()

if (typeof window !== 'undefined') {
  window.deviceStateService = deviceStateService
}