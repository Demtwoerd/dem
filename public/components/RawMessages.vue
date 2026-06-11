<template>
  <div>
    <div class="top-bar">
      <div>
        <h2>原始MQTT消息</h2>
        <span :class="['status-badge', statusClass]">{{ statusText }}</span>
      </div>
      <button class="btn btn-danger" @click="clearMessages">
        🗑️ 一键清除历史消息
      </button>
    </div>
    
    <div class="message-list">
      <div v-if="messages.length === 0" class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="7 10 12 15 17 10"></polyline>
          <line x1="12" y1="15" x2="12" y2="3"></line>
        </svg>
        <p>等待接收消息...</p>
        <p style="font-size: 12px; margin-top: 5px;">MQTT主题: class/iot26/checkin</p>
      </div>
      
      <div v-for="msg in reversedMessages" :key="msg.id" class="message-item">
        <div class="meta">
          <span>{{ msg.topic }}</span>
          <span>{{ msg.timestamp }}</span>
        </div>
        <div class="payload">{{ msg.payload }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'

const messages = ref([])
const statusText = ref('连接中...')
const statusClass = ref('status-disconnected')
let ws = null

const reversedMessages = computed(() => {
  return [...messages.value].reverse()
})

function initWebSocket() {
  ws = new WebSocket(`ws://${window.location.host}`)
  
  ws.onopen = () => {
    statusText.value = '已连接'
    statusClass.value = 'status-connected'
  }
  
  ws.onmessage = (event) => {
    const data = JSON.parse(event.data)
    if (data.type === 'history') {
      messages.value = data.data
    } else if (data.type === 'new') {
      messages.value.push(data.data)
    } else if (data.type === 'cleared') {
      messages.value = []
    }
  }
  
  ws.onclose = () => {
    statusText.value = '已断开'
    statusClass.value = 'status-disconnected'
    setTimeout(initWebSocket, 3000)
  }
  
  ws.onerror = () => {
    statusText.value = '连接错误'
    statusClass.value = 'status-disconnected'
  }
}

function clearMessages() {
  if (confirm('确定要清除所有历史消息吗？')) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'clear' }))
    } else {
      fetch('/api/messages', { method: 'DELETE' })
    }
  }
}

onMounted(() => {
  initWebSocket()
})

onUnmounted(() => {
  if (ws) {
    ws.close()
  }
})
</script>

<style scoped>
.message-list {
  max-height: 500px;
  overflow-y: auto;
}

.message-item {
  background: #f8f9fa;
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 10px;
  border-left: 4px solid #667eea;
}

.message-item .meta {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
  font-size: 12px;
  color: #888;
}

.message-item .payload {
  font-family: 'Courier New', monospace;
  font-size: 14px;
  color: #333;
  word-break: break-all;
}
</style>
