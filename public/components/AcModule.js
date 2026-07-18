(function() {
  const AcModule = {
    template: `
      <div class="module-page">
        <div class="breadcrumb">
          <a @click="$router.push('/')">{{ t('crumb.home') }}</a>
          <span class="sep">/</span>
          <a @click="$router.push('/device')">{{ t('crumb.device') }}</a>
          <span class="sep">/</span>
          <span class="current">{{ t('crumb.ac') }}</span>
        </div>

        <div class="page-header-card">
          <div class="page-header">
            <div class="header-left">
              <h2>{{ t('ac.title') }}</h2>
              <p>{{ t('ac.subtitle') }}</p>
            </div>
            <div class="header-actions">
              <button @click="refreshData" class="btn btn-primary">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 3"></path></svg>
                {{ refreshBtnLabel }}
              </button>
              <button @click="clearMessages" class="btn btn-warning">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"></circle><path d="M8 12h8"></path></svg>
                {{ clearBtnLabel }}
              </button>
            </div>
          </div>
        </div>

        <div class="status-card">
          <div class="status-row">
            <span :class="['status-tag', isConnected ? 'connected' : 'disconnected']">
              {{ isConnected ? t('common.connected') : t('common.disconnected') }}
            </span>
            <span class="status-text">{{ t('common.total_records', { n: messages.length }) }}</span>
          </div>
        </div>

        <div class="tab-switcher">
          <button v-for="tab in tabs" :key="tab.id" :class="['tab-btn', { active: activeTab === tab.id }]" @click="activeTab = tab.id">{{ tab.label }}</button>
        </div>

        <!-- 模块主页 -->
        <div v-if="activeTab === 'home'" class="module-content">
          <div class="data-cards">
            <div class="data-card">
              <div class="data-label">{{ t('ac.power') }}</div>
              <div class="data-value">{{ latestPower }}</div>
              <div class="data-status">
                <span :class="['status-tag', latestPower === t('ac.power_on') ? 'connected' : 'disconnected']">{{ latestPower }}</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">{{ t('ac.target_temp') }}</div>
              <div class="data-value">{{ targetTemp }} <span class="unit">℃</span></div>
              <div class="data-status">
                <span class="status-tag connected">{{ t('ac.target_temp_badge') }}</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">{{ t('ac.mode') }}</div>
              <div class="data-value">{{ latestMode }}</div>
              <div class="data-status">
                <span class="status-tag connected">{{ latestMode }}</span>
              </div>
            </div>
            <div class="data-card">
              <div class="data-label">{{ t('ac.env_temp') }}</div>
              <div class="data-value">{{ envTemp }} <span class="unit">℃</span></div>
              <div class="data-status">
                <span class="status-tag connected">{{ t('th.status_normal') }}</span>
              </div>
            </div>
          </div>

          <!-- 远程控制 -->
          <div class="control-section">
            <div class="control-title">{{ t('light.ctrl_title') }}</div>
            
            <!-- 控制消息提示 -->
            <div v-if="controlMessage" :class="['control-message', controlSuccess ? 'success' : 'error']">
              {{ controlMessage }}
            </div>
            
            <div class="control-row">
              <button :class="['btn', acPower ? 'btn-success' : 'btn-default', { 'btn-loading': isSending }]" @click="togglePower">
                {{ acPower ? t('ac.power_off') : t('ac.power_on') }}
              </button>
              <button :class="['btn', targetTemp === 24 ? 'btn-primary' : 'btn-default', { 'btn-loading': isSending }]" @click="setTemp(24)">24℃</button>
              <button :class="['btn', targetTemp === 26 ? 'btn-primary' : 'btn-default', { 'btn-loading': isSending }]" @click="setTemp(26)">26℃</button>
              <button :class="['btn', targetTemp === 28 ? 'btn-primary' : 'btn-default', { 'btn-loading': isSending }]" @click="setTemp(28)">28℃</button>
            </div>
            <div class="control-row">
              <button :class="['btn', targetMode === t('mod.ac_cool') ? 'btn-primary' : 'btn-default', { 'btn-loading': isSending }]" @click="setMode(t('mod.ac_cool'))">{{ t('mod.ac_cool') }}</button>
              <button :class="['btn', targetMode === t('mod.ac_heat') ? 'btn-primary' : 'btn-default', { 'btn-loading': isSending }]" @click="setMode(t('mod.ac_heat'))">{{ t('mod.ac_heat') }}</button>
              <button :class="['btn', targetMode === t('mod.ac_dry') ? 'btn-primary' : 'btn-default', { 'btn-loading': isSending }]" @click="setMode(t('mod.ac_dry'))">{{ t('mod.ac_dry') }}</button>
              <button :class="['btn', targetMode === t('mod.ac_fan') ? 'btn-primary' : 'btn-default', { 'btn-loading': isSending }]" @click="setMode(t('mod.ac_fan'))">{{ t('mod.ac_fan') }}</button>
            </div>
            
            <!-- IR学习模式按钮 -->
            <div class="control-row" style="margin-top: 16px;">
              <button :class="['btn btn-warning', { 'btn-loading': isSending }]" @click="studyIrCommand(IR_GROUP_MAP.power)">学习电源键</button>
              <button :class="['btn btn-warning', { 'btn-loading': isSending }]" @click="studyIrCommand(IR_GROUP_MAP.cool)">学习制冷键</button>
              <button :class="['btn btn-warning', { 'btn-loading': isSending }]" @click="studyIrCommand(IR_GROUP_MAP.heat)">学习制热键</button>
              <button :class="['btn btn-warning', { 'btn-loading': isSending }]" @click="studyIrCommand(IR_GROUP_MAP.dry)">学习除湿键</button>
            </div>
          </div>

          <div v-if="messages.length === 0" class="empty-state">
            <p>{{ t('common.no_data') }}</p>
            <p class="empty-hint">{{ t('common.wait_data') }}</p>
          </div>
        </div>

        <!-- 原始消息 -->
        <div v-if="activeTab === 'raw'" class="module-content">
          <div v-if="messages.length === 0" class="empty-state">
            <p>{{ t('common.no_data') }}</p>
            <p class="empty-hint">{{ t('tab.wait_raw') }}</p>
          </div>
          <div v-else class="message-list-scroll">
            <div class="message-timeline">
              <div v-for="(msg, index) in messages.slice(0, 50)" :key="msg.id" class="timeline-item">
                <div class="timeline-dot"></div>
                <div class="timeline-content">
                  <div class="timeline-time">{{ msg.timestamp }}</div>
                  <div class="message-card">
                    <div class="message-meta"><span class="meta-item">{{ t('msg.index') }}: {{ index + 1 }}</span><span class="meta-item">{{ t('msg.module') }}: {{ t('msg.module_ac') }}</span></div>
                    <pre class="message-body">{{ msg.payload }}</pre>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 解析数据 -->
        <div v-if="activeTab === 'parsed'" class="module-content">
          <div v-if="displayMessages.length === 0" class="empty-state">
            <p>{{ t('common.no_data') }}</p>
            <p class="empty-hint">{{ t('tab.wait_parsed') }}</p>
          </div>
          <div v-else class="message-list-scroll">
            <table class="data-table">
              <thead><tr><th>状态</th><th>{{ t('ac.target_temp') }}</th><th>{{ t('ac.mode') }}</th><th>{{ t('ac.env_temp') }}</th><th>{{ t('msg.time') }}</th></tr></thead>
              <tbody>
                <tr v-for="item in displayMessages" :key="item._key">
                  <td><span :class="['status-tag', item.power === t('ac.power_on') ? 'connected' : 'disconnected']">{{ item.power }}</span></td>
                  <td>{{ item.targetTemp }}</td>
                  <td>{{ item.mode }}</td>
                  <td>{{ item.envTemp }}</td>
                  <td>{{ item.time }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `,
    setup() {
      function t(key, params) { return window.I18N ? window.I18N.t(key, params) : key }

      const MODULE_ID = 'ac'
      const messages = Vue.ref([])
      const isConnected = Vue.ref(window.deviceStateService ? window.deviceStateService.getOnline(MODULE_ID) : false)
      const activeTab = Vue.ref('home')
      const acPower = Vue.ref(false)
      const targetTemp = Vue.ref(26)
      const targetMode = Vue.ref(t('mod.ac_cool'))
      const controlMessage = Vue.ref('')
      const controlSuccess = Vue.ref(true)
      const isSending = Vue.ref(false)
      let pendingAction = null

      // IR 组号映射表（根据硬件学习的组号配置）
      const IR_GROUP_MAP = {
        'power': 0,
        'cool': 1,
        'heat': 2,
        'dry': 3,
        'fan': 4,
        'temp_up': 5,
        'temp_down': 6,
        'wind_up': 7,
        'wind_down': 8,
        'swing': 9
      };

      // 模式到组号的映射
      const MODE_GROUP_MAP = {
        'cool': IR_GROUP_MAP.cool,
        'heat': IR_GROUP_MAP.heat,
        'dry': IR_GROUP_MAP.dry,
        'fan': IR_GROUP_MAP.fan
      };

      const refreshBtnLabel = Vue.computed(() => t('common.refresh'))
      const clearBtnLabel = Vue.computed(() => t('common.clear'))

      function handleMessage(event) {
        try {
          const msg = event;
          if (msg.type === 'history') {
            messages.value = msg.data.filter(m => m.module === MODULE_ID);
          } else if (msg.type === 'new' && msg.data.module === MODULE_ID) {
            messages.value.unshift(msg.data);
            if (messages.value.length > 50) messages.value.pop();
            // 处理硬件响应
            handleDeviceResponse(msg.data.payload);
          } else if (msg.type === 'status') {
            const online = msg.data[MODULE_ID] ? msg.data[MODULE_ID].online : false;
            isConnected.value = online;
            if (window.deviceStateService) {
              window.deviceStateService.setOnline(MODULE_ID, online);
            }
          } else if (msg.type === 'cleared') {
            messages.value = [];
          } else if (msg.type === 'command-result') {
            // 服务器命令发送结果
            if (msg.module === 'ac') {
              console.log(`[${MODULE_ID}] 命令发送结果: ${msg.success ? '成功' : '失败'} - ${msg.message}`);
            }
          } else if (msg.type === 'state-change') {
            // 空调开关状态变更（来自语音控制或其他客户端）
            if (msg.data && msg.data.ac && msg.data.ac.on !== undefined) {
              acPower.value = msg.data.ac.on;
              console.log(`[${MODULE_ID}] 空调状态同步: ${msg.data.ac.on ? '开' : '关'}`);
            }
          }
        } catch (e) { console.error(`[${MODULE_ID}] Parse failed:`, e); }
      }

      function handleClose() {
        console.log(`[${MODULE_ID}] WebSocket disconnected`);
        isConnected.value = false;
      }

      function handleStateUpdated(msg) {
        if (msg.data.ac) {
          const acState = msg.data.ac;
          if (acState.on !== undefined) {
            acPower.value = acState.on;
          }
          if (acState.temperature !== undefined) {
            targetTemp.value = acState.temperature;
          }
          if (acState.mode !== undefined) {
            targetMode.value = acState.mode;
          }
        }
      }

      // 处理硬件响应
      function handleDeviceResponse(payloadStr) {
        try {
          const p = JSON.parse(payloadStr);
          if (p.cmd && pendingAction) {
            const action = pendingAction.action;
            const cmd = p.cmd; // "study" 或 "send"
            const status = p.status; // "success", "failed", "timeout"
            const message = p.message; // "learn done", "send done", "no response"

            if ((action === 'study' && cmd === 'study') || 
                (action === 'send' && cmd === 'send')) {
              
              controlSuccess.value = status === 'success';
              controlMessage.value = status === 'success' 
                ? message 
                : (status === 'timeout' ? '学习超时: ' + message : '操作失败: ' + message);
              
              pendingAction = null;
              isSending.value = false;
              
              setTimeout(() => { controlMessage.value = ''; }, 5000);
              console.log(`[${MODULE_ID}] 硬件响应: ${status} - ${message}`);
            }
          }
        } catch (e) {}
      }

      function handleOnlineChange(online) {
        isConnected.value = online;
      }

      Vue.onMounted(() => {
        window.webSocketService.connect();
        window.webSocketService.on('message', handleMessage);
        window.webSocketService.on('close', handleClose);
        window.webSocketService.on('state-updated', handleStateUpdated);
        if (window.deviceStateService) {
          isConnected.value = window.deviceStateService.getOnline(MODULE_ID);
          window.deviceStateService.on(MODULE_ID, 'online', handleOnlineChange);
        }
      });
      Vue.onBeforeUnmount(() => {
        window.webSocketService.off('message', handleMessage);
        window.webSocketService.off('close', handleClose);
        window.webSocketService.off('state-updated', handleStateUpdated);
        if (window.deviceStateService) {
          window.deviceStateService.off(MODULE_ID, 'online', handleOnlineChange);
        }
      });
      const tabs = [
        { id: 'home', label: t('tab.home') },
        { id: 'raw', label: t('tab.raw') },
        { id: 'parsed', label: t('tab.parsed') }
      ]

      function getLatest(field, def) {
        if (messages.value.length === 0) return def
        try { const p = JSON.parse(messages.value[0].payload); return p[field] !== undefined ? p[field] : def }
        catch (e) { return def }
      }

      const latestPower = Vue.computed(() => getLatest('power', '--'))
      const latestMode = Vue.computed(() => getLatest('mode', '--'))
      const envTemp = Vue.computed(() => getLatest('envTemp', '--'))

      const displayMessages = Vue.computed(function() {
        return messages.value.slice(0, 50).map(function(msg) {
          try {
            const p = JSON.parse(msg.payload)
            if (p.cmd && p.status) {
              return { 
                power: '学习', 
                targetTemp: '组号: ' + p.group, 
                mode: '状态: ' + p.status, 
                envTemp: p.message, 
                time: msg.timestamp, 
                _key: msg.id 
              }
            }
            if (p.status === 'alive' && p.device === 'ir3861') {
              return { 
                power: '在线', 
                targetTemp: '--', 
                mode: '--', 
                envTemp: '--', 
                time: msg.timestamp, 
                _key: msg.id 
              }
            }
            return { 
              power: p.power || '--', 
              targetTemp: p.targetTemp ? p.targetTemp + ' ℃' : '--', 
              mode: p.mode || '--', 
              envTemp: p.envTemp ? p.envTemp + ' ℃' : '--', 
              time: p.time || msg.timestamp, 
              _key: msg.id 
            }
          } catch (e) { return { power: '--', targetTemp: '--', mode: '--', envTemp: '--', time: msg.timestamp, _key: msg.id } }
        })
      })

      async function sendCommand(action, group) {
        if (isSending.value) {
          controlMessage.value = '请等待上一个命令完成';
          controlSuccess.value = false;
          setTimeout(() => { controlMessage.value = ''; }, 2000);
          return;
        }

        if (!window.webSocketService.isOpen()) {
          controlMessage.value = t('common.ws_disconnected') || 'WebSocket未连接';
          controlSuccess.value = false;
          setTimeout(() => { controlMessage.value = ''; }, 3000);
          return;
        }

        if (!isConnected.value) {
          controlMessage.value = t('ac.feedback_device_offline') || '设备无法连接';
          controlSuccess.value = false;
          setTimeout(() => { controlMessage.value = ''; }, 3000);
          return;
        }

        if (typeof group !== 'number' || group < 0 || group > 9) {
          controlMessage.value = '无效的组号，必须是 0-9';
          controlSuccess.value = false;
          setTimeout(() => { controlMessage.value = ''; }, 2000);
          return;
        }

        if (!['study', 'send'].includes(action)) {
          controlMessage.value = `无效的动作: ${action}`;
          controlSuccess.value = false;
          setTimeout(() => { controlMessage.value = ''; }, 2000);
          return;
        }

        isSending.value = true;
        controlMessage.value = action === 'study' 
          ? t('ac.studying') || '请在5秒内按下遥控器对应按键...'
          : t('ac.sending') || '正在发送命令...';
        controlSuccess.value = true;

        try {
          await window.sendSecuredMessage(window.webSocketService.ws, {
            type: 'command',
            module: 'ac',
            action: action,
            group: group
          });

          setTimeout(() => {
            controlMessage.value = action === 'study' 
              ? '学习命令已发送，请按遥控器按键'
              : '命令已发送';
            controlSuccess.value = true;
            isSending.value = false;
          }, 1000);

        } catch (e) {
          controlMessage.value = `${action === 'study' ? '学习' : '发送'}失败: ` + e.message;
          controlSuccess.value = false;
          isSending.value = false;
        }
      }

      async function sendIrCommand(group) {
        await sendCommand('send', group);
      }

      async function studyIrCommand(group) {
        await sendCommand('study', group);
      }

      function togglePower() { 
        const newPower = !acPower.value;
        acPower.value = newPower; 
        // 通知服务器广播状态变更，使首页和其他客户端同步
        if (window.webSocketService && window.webSocketService.isOpen()) {
          window.webSocketService.send({ type: 'ac-state-update', on: newPower });
          console.log(`[${MODULE_ID}] 已通知服务器空调状态: ${newPower ? '开' : '关'}`);
        }
        sendIrCommand(IR_GROUP_MAP.power);
      }
      
      function setTemp(t_val) { 
        const current = targetTemp.value;
        targetTemp.value = t_val; 
        if (t_val > current) {
          sendIrCommand(IR_GROUP_MAP.temp_up);
        } else if (t_val < current) {
          sendIrCommand(IR_GROUP_MAP.temp_down);
        }
      }
      
      function setMode(m) { 
        targetMode.value = m; 
        const modeKey = m === t('mod.ac_cool') ? 'cool' :
                        m === t('mod.ac_heat') ? 'heat' :
                        m === t('mod.ac_dry') ? 'dry' : 'fan';
        sendIrCommand(MODE_GROUP_MAP[modeKey]);
      }

      function refreshData() { 
        window.webSocketService.send({ type: 'refresh', module: MODULE_ID });
      }
      
      function clearMessages() { 
        window.webSocketService.send({ type: 'clear' });
      }

      return { t, messages, isConnected, activeTab, tabs, acPower, targetTemp, targetMode, latestPower, latestMode, envTemp, displayMessages, controlMessage, controlSuccess, isSending, togglePower, setTemp, setMode, refreshData, clearMessages, refreshBtnLabel, clearBtnLabel, studyIrCommand, IR_GROUP_MAP }
    }
  }
  window.AcModule = AcModule
})()
