<template>
  <div>
    <div class="top-bar">
      <div>
        <h2>解析数据展示</h2>
        <span :class="['status-badge', statusClass]">{{ statusText }}</span>
      </div>
      <button class="btn btn-danger" @click="clearMessages">
        🗑️ 一键清除历史消息
      </button>
    </div>
    
    <div class="filter-section">
      <div class="filter-group">
        <label for="filterId">试验箱号码 (ID)</label>
        <input 
          type="text" 
          id="filterId" 
          v-model="filterId" 
          placeholder="输入试验箱号码"
        >
      </div>
      <div class="filter-group">
        <label for="filterName">姓名</label>
        <input 
          type="text" 
          id="filterName" 
          v-model="filterName" 
          placeholder="输入姓名"
        >
      </div>
    </div>
    
    <div class="table-container">
      <table class="data-table">
        <thead>
          <tr>
            <th>序号</th>
            <th>试验箱号码 (ID)</th>
            <th>姓名</th>
            <th>时间</th>
            <th>温度 (℃)</th>
            <th>接收时间</th>
            <th>源文件</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="filteredData.length === 0">
            <td colspan="7" class="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
              </svg>
              <p>{{ (filterId || filterName) ? '没有匹配的数据' : '暂无数据' }}</p>
            </td>
          </tr>
          <tr v-for="(item, index) in filteredData" :key="item.id">
            <td>{{ filteredData.length - index }}</td>
            <td><strong>{{ item.parsed.id || '-' }}</strong></td>
            <td>{{ item.parsed.name || '-' }}</td>
            <td>{{ item.parsed.time || '-' }}</td>
            <td :class="getTempClass(item.parsed.temp)">{{ item.parsed.temp || '-' }} ℃</td>
            <td>{{ item.timestamp }}</td>
            <td>checkin_temp_app.c</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'

const messages = ref([])
const filterId = ref('')
const filterName = ref('')
const statusText = ref('连接中...')
const statusClass = ref('status-disconnected')
let ws = null

const parsedData = computed(() => {
  return messages.value.map(msg => {
    try {
      return {
        ...msg,
        parsed: JSON.parse(msg.payload)
      }
    } catch {
      return {
        ...msg,
        parsed: null
      }
    }
  }).filter(item => item.parsed !== null)
})

const filteredData = computed(() => {
  const idFilter = filterId.value.trim().toLowerCase()
  const nameFilter = filterName.value.trim().toLowerCase()
  
  return parsedData.value.filter(item => {
    const idMatch = !idFilter || (item.parsed.id && item.parsed.id.toLowerCase().includes(idFilter))
    const nameMatch = !nameFilter || (item.parsed.name && item.parsed.name.toLowerCase().includes(nameFilter))
    return idMatch && nameMatch
  }).reverse()
})

function getTempClass(temp) {
  const tempValue = parseFloat(temp)
  return tempValue > 30 ? 'temp-high' : 'temp-normal'
}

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
.filter-section {
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.filter-group label {
  font-size: 14px;
  color: #555;
  font-weight: 500;
}

.filter-group input {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 14px;
  min-width: 150px;
}

.filter-group input:focus {
  outline: none;
  border-color: #667eea;
}

.table-container {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
}

.data-table th,
.data-table td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #eee;
}

.data-table th {
  background: #f8f9fa;
  font-weight: 600;
  color: #555;
}

.data-table tr:hover {
  background: #f8f9fa;
}

.temp-high {
  color: #dc3545;
  font-weight: 600;
}

.temp-normal {
  color: #28a745;
}
</style>
