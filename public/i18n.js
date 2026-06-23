// 全局 i18n 多语言系统（支持 zh-CN / en-US）
// 使用方式： window.I18N.t('key') 或 window.I18N.setLocale('en-US')

(function() {
  const locales = {
    'zh-CN': {
      // === 通用 ===
      'common.loading': '加载中...',
      'common.yes': '是',
      'common.no': '否',
      'common.online': '在线',
      'common.offline': '离线',
      'common.connected': '已连接',
      'common.disconnected': '未连接',
      'common.no_data': '暂无数据',
      'common.wait_data': '等待数据推送...',
      'common.refreshing': '正在刷新...',
      'common.total_records': '共 {n} 条数据记录',
      'common.system_online': '系统在线',
      'common.partial_offline': '部分设备离线',
      'common.modules': '个功能模块',
      'common.connected_short': '已连',
      'common.unknown': '未知',

      // === 顶部导航 ===
      'header.home': '首页',
      'header.device_control': '设备控制',
      'header.title': 'OpenHarmony 家居设备控制系统',
      'header.subtitle': '基于 OpenHarmony 操作系统',
      'header.logout': '退出登录',
      'header.language': '语言',

      // === 首页 ===
      'home.title': 'OpenHarmony 家居控制',
      'home.subtitle': '实时监测 · 设备控制中心',
      'home.ws_connected': 'WebSocket 已连接',
      'home.ws_disconnected': 'WebSocket 未连接',

      'home.door_title': '门禁控制',
      'home.door_subtitle': '一键开门 · 安全守护',
      'home.door_locked': '已锁定',
      'home.door_opened': '已开锁',
      'home.door_unknown': '未知',
      'home.door_method': '开门方式',
      'home.door_today': '今日开门',
      'home.door_recent': '最近开门记录',
      'home.door_no_record': '暂无记录，等待开门信息...',
      'home.door_sending': '正在发送开门命令...',
      'home.door_sending_btn': '发送中...',
      'home.door_open_btn': '开门',
      'home.door_view_all': '查看全部记录',
      'home.door_pending_msg': '等待设备响应...',
      'home.door_send_fail': '发送失败',
      'home.door_ws_offline': 'WebSocket 未连接，请稍后重试',
      'home.door_timeout': '请求超时，请重试',

      'home.ac_title': '智能空调',
      'home.ac_subtitle': '智慧控温 · 舒适生活',
      'home.ac_env_temp': '当前室温',
      'home.ac_mode': '运行模式',
      'home.ac_switch': '切换模式（{m}）',
      'home.ac_detail': '详细设置',
      'home.ac_on': '开',
      'home.ac_off': '关',
      'home.ac_mode_cool': '制冷',
      'home.ac_mode_heat': '制热',
      'home.ac_mode_dry': '除湿',
      'home.ac_mode_fan': '通风',
      'home.ac_mode_auto': '自动',

      'home.overview_online': '在线设备',
      'home.overview_env': '环境温度',
      'home.overview_door': '今日开门',
      'home.overview_door_status': '门禁状态',
      'home.overview_msg': '实时消息',
      'home.overview_msg_unit': '条 / 近 60 秒',
      'home.overview_empty': '暂无数据',

      'home.footer_copyright': '© OpenHarmony 家居控制中心 · 基于鸿蒙操作系统',
      'home.footer_version': '版本 v1.0',

      'home.door_success': '成功开门',
      'home.door_ws_not_connected': 'WebSocket 未连接，请稍后重试',
      'home.door_send_failed': '发送失败，请稍后重试',
      'home.door_open_short': '开门',
      'home.door_close_short': '关门',
      'home.door_device': '设备',
      'home.door_method_password': '密码',
      'home.door_unlocked': '已开锁',
      'home.door_power_off': '关',
      'home.ac_power_off': '关',
      'home.ac_mode_temp': '模式（{m}）',
      'home.gas_ppm': '气体浓度：{v}',
      'home.gas_alarm': '气体报警',
      'home.gas_normal': '气体正常',
      'home.light_on': '开启',
      'home.light_off': '关闭',
      'home.overview_env_temp': '环境温度',
      'home.overview_msg_unit': '条/近 60 秒',

      'home.popup_detail': '设备数据详情',
      'home.popup_show_value': '显示值',
      'home.popup_update_time': '更新时间',
      'home.popup_msg_type': '消息类型',
      'home.popup_raw_data': '原始数据',

      // === 设备控制中心 ===
      'devhub.title': '设备控制',
      'devhub.subtitle': '家居设备总控中心，管理所有传感器与执行器模块',
      'devhub.refresh_all': '刷新全部数据',
      'devhub.clear_all': '清空全部数据',
      'devhub.enter_module': '进入模块',

      'devhub.temp_humidity_name': '温湿度传感器',
      'devhub.temp_humidity_desc': 'AHT20 环境温湿度实时监测',
      'devhub.gas_name': '可燃气体检测',
      'devhub.gas_desc': 'MQ-2 可燃气体浓度与报警监测',
      'devhub.light_name': '智能感应灯',
      'devhub.light_desc': '人体感应 + 环境光线自动控制',
      'devhub.door_name': '门禁控制',
      'devhub.door_desc': '智能门锁状态与开门记录',
      'devhub.ac_name': '智能空调',
      'devhub.ac_desc': '运行模式、设定温度远程控制',
      'devhub.oled_name': 'OLED 显示屏',
      'devhub.oled_desc': '远程切换页面 · 点亮/熄灭屏幕',

      // === 模块名称（卡片上使用的短名称）===
      'mod.temp_humidity': '温湿度传感器',
      'mod.gas': '可燃气体检测',
      'mod.light': '智能感应灯',
      'mod.door': '门禁控制',
      'mod.ac': '智能空调',
      'mod.oled': 'OLED 显示屏',
      'mod.ac_cool': '制冷',
      'mod.ac_heat': '制热',
      'mod.ac_dry': '除湿',
      'mod.ac_fan': '通风',
      'mod.ac_auto': '自动',

      // === 面包屑 ===
      'crumb.home': '首页',
      'crumb.device': '设备控制',
      'crumb.temp_humidity': '温湿度传感器',
      'crumb.gas': '可燃气体检测',
      'crumb.light': '智能感应灯',
      'crumb.door': '门禁控制',
      'crumb.ac': '智能空调',
      'crumb.oled': 'OLED 显示屏',

      // === 通用 Tab ===
      'tab.home': '模块主页',
      'tab.raw': '原始消息',
      'tab.parsed': '解析数据',
      'tab.wait_raw': '等待设备原始消息推送...',
      'tab.wait_parsed': '等待设备解析数据推送...',

      // === 温湿度模块 ===
      'th.title': '温湿度传感器',
      'th.subtitle': '通过 I2C 接口读取 AHT20 传感器数据，实时解析环境温湿度',
      'th.temperature': '温度',
      'th.humidity': '湿度',
      'th.status_normal': '正常',

      // === 气体模块 ===
      'gas.title': '可燃气体检测',
      'gas.subtitle': '通过 MQ-2 传感器采集环境可燃气体浓度，实时报警监测',
      'gas.adc': 'ADC 采样值',
      'gas.concentration': '气体浓度',
      'gas.alarm': '报警状态',
      'gas.level_normal': '正常',
      'gas.level_warn': '警告',
      'gas.level_alarm': '报警',

      // === 感应灯模块 ===
      'light.title': '智能感应灯',
      'light.subtitle': '人体感应 + 环境光线，智能控制灯光开关与亮度',
      'light.state': '灯光状态',
      'light.on': '开启',
      'light.off': '关闭',
      'light.brightness': '亮度占比',
      'light.motion': '人体感应',
      'light.motion_yes': '有人',
      'light.motion_no': '无人',
      'light.ambient': '环境光线',
      'light.ambient_bright': '明亮',
      'light.ambient_dark': '昏暗',
      'light.ctrl_title': '远程控制',
      'light.toggle_on': '关闭灯光',
      'light.toggle_off': '开启灯光',
      'light.set_brightness_50': '设置亮度 50%',
      'light.set_brightness_100': '设置亮度 100%',

      // === 门禁模块 ===
      'door.title': '门禁控制',
      'door.subtitle': '智能门锁状态监测，记录开门历史，支持远程控制',
      'door.lock_state': '门锁状态',
      'door.open_times': '今日开门次数',
      'door.latest_method': '最近开门方式',
      'door.ctrl_title': '远程控制',
      'door.ctrl_subtitle': '为家人开启一扇温暖的门，或锁定一份安心的守护',
      'door.panel_open_label': '远程开门',
      'door.panel_open_desc': '一键为家人打开大门，阳光与温暖即刻涌入',
      'door.panel_open_btn': '立即开门',
      'door.panel_close_label': '远程锁定',
      'door.panel_close_desc': '一键锁定家中大门，为每一位家人筑起安全的屏障',
      'door.panel_close_btn': '立即锁定',
      'door.status_ready_title': '门禁控制服务已就绪',
      'door.status_ready_desc': '系统已连接，可随时远程开关门',
      'door.feedback_pending': '处理中',
      'door.feedback_success': '发送成功',
      'door.feedback_fail': '发送失败',
      'door.feedback_sent': '已发送',
      'door.feedback_success_open': '✅ 门禁设备已响应，门已打开',
      'door.feedback_success_lock': '✅ 门禁设备已响应，门已锁定',
      'door.feedback_ws_offline': 'WebSocket 未连接，请稍后重试',
      'door.feedback_ws_offline_hint': '请检查浏览器网络后重试',
      'door.feedback_sent_open': '📤 命令已发送到 MQTT (开门)，等待设备响应...',
      'door.feedback_sent_lock': '📤 命令已发送到 MQTT (关门)，等待设备响应...',
      'door.feedback_timeout': '⚠️ 命令已发送到 MQTT，但 10 秒内未收到设备响应，请检查设备是否在线',
      'door.event_open': '检测到开门事件',
      'door.event_close': '检测到关门事件',
      'door.event_message': '收到门禁消息',
      'door.locked': '已锁定',
      'door.unlocked': '已开锁',
      'door.user_unknown': '未知',
      'door.user_device': '设备',
      'door.ctrl_method_unknown': '未知',
      'door.no_record_short': '暂无记录',
      'door.wait_event': '等待门禁事件推送...',

      // === 空调模块 ===
      'ac.title': '智能空调',
      'ac.subtitle': '实时监测空调运行状态，支持远程设置温度与运行模式',
      'ac.power': '开关机状态',
      'ac.power_on': '开机',
      'ac.power_off': '关机',
      'ac.target_temp': '设定温度',
      'ac.target_temp_badge': '目标温度',
      'ac.mode': '运行模式',
      'ac.env_temp': '环境温度',
      'ac.ctrl_title': '远程控制',
      'ac.mode_cool': '制冷',
      'ac.mode_heat': '制热',
      'ac.mode_dry': '除湿',
      'ac.mode_fan': '送风',

      // === OLED 模块 ===
      'oled.title': 'OLED显示屏 控制详情',
      'oled.subtitle': '控制OLED显示屏的页面切换与内容显示，支持远程更新显示数据',
      'oled.display_page': '显示页面',
      'oled.page_main': '主菜单',
      'oled.page_temp': '温湿度',
      'oled.page_light': '光照',
      'oled.page_gas': '气体',
      'oled.page_pir': '人体红外',
      'oled.switch_page': '切换页面',
      'oled.turn_on': '点亮屏幕',
      'oled.turn_off': '熄灭屏幕',
      'oled.screen_on': '点亮',
      'oled.screen_off': '熄灭',

      // === 消息元信息 ===
      'msg.index': '序号',
      'msg.module': '模块',
      'msg.module_temp_humidity': '温湿度',
      'msg.module_gas': '可燃气体',
      'msg.module_light': '感应灯',
      'msg.module_door': '门禁',
      'msg.module_ac': '空调',
      'msg.module_oled': 'OLED',
      'msg.time': '时间',
      'msg.status': '状态',

      // === 登录页 ===
      'auth.brand_title': 'OpenHarmony 家居控制中心',
      'auth.brand_subtitle': '基于鸿蒙操作系统的智能家居统一管理平台',
      'auth.brand_tagline': '从今天起，让家更懂你',
      'auth.welcome_back': '欢迎回来',
      'auth.no_account_hint': '还没有账号？加入智能家居大家庭，让家随你而动。',
      'auth.ready_to_join': '准备好加入我们',
      'auth.have_account_hint': '已有账号？直接登录，进入您的智能家居控制中心。',
      'auth.tab_login': '登录',
      'auth.tab_register': '注册',
      'auth.form_login_title': '账号登录',
      'auth.form_login_sub': '请输入您的用户名与密码，进入智能家居控制中心',
      'auth.form_register_title': '创建账号',
      'auth.form_register_sub': '填写您的基本信息，一键加入智能家居控制中心',
      'auth.forgot_password': '忘记密码？',
      'auth.btn_login_submit': '立即登录',
      'auth.btn_register_submit': '立即注册',
      'auth.btn_login': '返回登录',
      'auth.btn_register': '立即注册',
      'auth.field_username': '用户名',
      'auth.field_password': '密码',
      'auth.field_name': '姓名（可选）',
      'auth.field_confirm_password': '确认密码',
      'auth.hint_username': '3-20 位字母 / 数字 / 下划线',
      'auth.hint_password': '8-32 位，必须包含大小写字母与数字',
      'auth.hint_password_login': '请输入密码（至少 8 位）',
      'auth.hint_confirm_password': '请再次确认密码',
      'auth.hint_name': '1-20 位中英文 / 数字 / 空格 / 下划线 / 连字符',
      'auth.btn_login': '登 录',
      'auth.btn_register': '注 册',
      'auth.info_have_account': '有账号？去登录',
      'auth.info_no_account': '没有账号？立即注册',
      'auth.tip_login_first': '请先登录后使用本系统',
      'auth.error_empty_username': '请输入用户名',
      'auth.error_invalid_username': '用户名必须为 3-20 位字母、数字或下划线',
      'auth.error_empty_password': '请输入密码',
      'auth.error_password_length': '密码至少 8 位',
      'auth.error_invalid_password': '密码 8-32 位，必须包含大小写字母和数字，可使用 _ ! @ # $ % ^ & *',
      'auth.error_empty_confirm': '请再次输入密码',
      'auth.error_password_mismatch': '两次输入的密码不一致',
      'auth.error_empty_name': '请输入姓名',
      'auth.error_invalid_name': '姓名 1-20 位，仅支持中英文、数字、空格、下划线和连字符',
      'auth.error_user_not_found': '该账号尚未注册，请先注册',
      'auth.error_wrong_password': '用户名或密码错误',
      'auth.error_user_exists': '该用户名已注册，请直接登录',
      'auth.error_storage_failed': '登录态保存失败，请检查浏览器隐私设置',
      'auth.success_registered': '注册成功！即将跳转登录页...',
      'auth.success_logged_in': '登录成功！欢迎回来',

      // === 路由守卫 ===
      'router.auth_required': '请先登录后再访问',
    },

    'en-US': {
      // === Common ===
      'common.loading': 'Loading...',
      'common.yes': 'Yes',
      'common.no': 'No',
      'common.online': 'Online',
      'common.offline': 'Offline',
      'common.connected': 'Connected',
      'common.disconnected': 'Disconnected',
      'common.no_data': 'No data',
      'common.wait_data': 'Waiting for device data...',
      'common.refreshing': 'Refreshing...',
      'common.total_records': '{n} records in total',
      'common.system_online': 'System online',
      'common.partial_offline': 'Some devices are offline',
      'common.modules': 'modules',
      'common.connected_short': 'OK',
      'common.unknown': 'Unknown',

      // === Header ===
      'header.home': 'Home',
      'header.device_control': 'Devices',
      'header.title': 'OpenHarmony Home Control System',
      'header.subtitle': 'Powered by OpenHarmony OS',
      'header.logout': 'Logout',
      'header.language': 'Language',

      // === Home ===
      'home.title': 'OpenHarmony Home Control',
      'home.subtitle': 'Real-time monitoring · Device control hub',
      'home.ws_connected': 'WebSocket Connected',
      'home.ws_disconnected': 'WebSocket Disconnected',

      'home.door_title': 'Door Access',
      'home.door_subtitle': 'One-tap unlock · Safe & Secure',
      'home.door_locked': 'Locked',
      'home.door_opened': 'Unlocked',
      'home.door_unknown': 'Unknown',
      'home.door_method': 'Access method',
      'home.door_today': 'Opened today',
      'home.door_recent': 'Recent Access',
      'home.door_no_record': 'No records yet, waiting for access events...',
      'home.door_sending': 'Sending unlock command...',
      'home.door_sending_btn': 'Sending...',
      'home.door_open_btn': 'Unlock',
      'home.door_view_all': 'View All Records',
      'home.door_pending_msg': 'Waiting for device response...',
      'home.door_send_fail': 'Send failed',
      'home.door_ws_offline': 'WebSocket not connected, please retry',
      'home.door_timeout': 'Request timeout, please retry',

      'home.ac_title': 'Smart Air Conditioner',
      'home.ac_subtitle': 'Smart climate · Comfort living',
      'home.ac_env_temp': 'Current room',
      'home.ac_mode': 'Mode',
      'home.ac_switch': 'Switch Mode ({m})',
      'home.ac_detail': 'Detailed Settings',
      'home.ac_on': 'ON',
      'home.ac_off': 'OFF',
      'home.ac_mode_cool': 'Cool',
      'home.ac_mode_heat': 'Heat',
      'home.ac_mode_dry': 'Dry',
      'home.ac_mode_fan': 'Fan',
      'home.ac_mode_auto': 'Auto',

      'home.overview_online': 'Online Devices',
      'home.overview_env': 'Room Temperature',
      'home.overview_door': 'Door Opens Today',
      'home.overview_door_status': 'Door Status',
      'home.overview_msg': 'Live Messages',
      'home.overview_msg_unit': 'in last 60s',
      'home.overview_empty': 'No data',

      'home.footer_copyright': '© OpenHarmony Home Control Center · Powered by OpenHarmony OS',
      'home.footer_version': 'Version v1.0',

      'home.door_success': 'Door unlocked successfully',
      'home.door_ws_not_connected': 'WebSocket not connected, please retry',
      'home.door_send_failed': 'Send failed, please retry',
      'home.door_open_short': 'Open',
      'home.door_close_short': 'Close',
      'home.door_device': 'Device',
      'home.door_method_password': 'Password',
      'home.door_unlocked': 'Unlocked',
      'home.ac_power_off': 'Off',
      'home.ac_mode_temp': 'Mode ({m})',
      'home.gas_ppm': 'Gas: {v}',
      'home.gas_alarm': 'Gas Alarm',
      'home.gas_normal': 'Gas Normal',
      'home.light_on': 'ON',
      'home.light_off': 'OFF',
      'home.overview_env_temp': 'Room Temperature',
      'home.overview_msg_unit': 'in last 60s',

      'home.popup_detail': 'Device Data Details',
      'home.popup_show_value': 'Display Value',
      'home.popup_update_time': 'Updated At',
      'home.popup_msg_type': 'Message Type',
      'home.popup_raw_data': 'Raw Data',

      // === Device Hub ===
      'devhub.title': 'Device Control',
      'devhub.subtitle': 'The central hub for all sensors and actuators in your home',
      'devhub.refresh_all': 'Refresh All',
      'devhub.clear_all': 'Clear All',
      'devhub.enter_module': 'Enter',

      'devhub.temp_humidity_name': 'Temperature & Humidity',
      'devhub.temp_humidity_desc': 'Real-time AHT20 sensor monitoring',
      'devhub.gas_name': 'Combustible Gas',
      'devhub.gas_desc': 'MQ-2 gas concentration and alarm monitoring',
      'devhub.light_name': 'Smart Sensor Light',
      'devhub.light_desc': 'PIR motion + ambient light auto control',
      'devhub.door_name': 'Door Access',
      'devhub.door_desc': 'Smart lock status + access history',
      'devhub.ac_name': 'Smart Air Conditioner',
      'devhub.ac_desc': 'Remote temperature & mode control',
      'devhub.oled_name': 'OLED Display',
      'devhub.oled_desc': 'Remote page switching · screen on/off',

      // === Module short names ===
      'mod.temp_humidity': 'Temperature & Humidity',
      'mod.gas': 'Gas Detection',
      'mod.light': 'Smart Sensor Light',
      'mod.door': 'Door Access',
      'mod.ac': 'Smart Air Conditioner',
      'mod.oled': 'OLED Display',
      'mod.ac_cool': 'Cool',
      'mod.ac_heat': 'Heat',
      'mod.ac_dry': 'Dry',
      'mod.ac_fan': 'Fan',
      'mod.ac_auto': 'Auto',

      // === Breadcrumbs ===
      'crumb.home': 'Home',
      'crumb.device': 'Device Control',
      'crumb.temp_humidity': 'Temperature & Humidity',
      'crumb.gas': 'Combustible Gas',
      'crumb.light': 'Smart Sensor Light',
      'crumb.door': 'Door Access',
      'crumb.ac': 'Smart Air Conditioner',
      'crumb.oled': 'OLED Display',

      // === Tabs ===
      'tab.home': 'Overview',
      'tab.raw': 'Raw Messages',
      'tab.parsed': 'Parsed Data',
      'tab.wait_raw': 'Waiting for raw messages...',
      'tab.wait_parsed': 'Waiting for parsed data...',

      // === Temperature/Humidity ===
      'th.title': 'Temperature & Humidity Sensor',
      'th.subtitle': 'Reads AHT20 over I2C, parses ambient T/H in real time',
      'th.temperature': 'Temperature',
      'th.humidity': 'Humidity',
      'th.status_normal': 'Normal',

      // === Gas ===
      'gas.title': 'Combustible Gas Detection',
      'gas.subtitle': 'MQ-2 sensor samples ambient gas concentration with real-time alarms',
      'gas.adc': 'ADC Sampling',
      'gas.concentration': 'Gas Concentration',
      'gas.alarm': 'Alarm Status',
      'gas.level_normal': 'Normal',
      'gas.level_warn': 'Warning',
      'gas.level_alarm': 'Alarm',

      // === Light ===
      'light.title': 'Smart Sensor Light',
      'light.subtitle': 'Motion + ambient light — smart lighting auto control with dimming',
      'light.state': 'Light Status',
      'light.on': 'ON',
      'light.off': 'OFF',
      'light.brightness': 'Brightness',
      'light.motion': 'PIR Motion',
      'light.motion_yes': 'Detected',
      'light.motion_no': 'Clear',
      'light.ambient': 'Ambient Light',
      'light.ambient_bright': 'Bright',
      'light.ambient_dark': 'Dim',
      'light.ctrl_title': 'Remote Control',
      'light.toggle_on': 'Turn OFF',
      'light.toggle_off': 'Turn ON',
      'light.set_brightness_50': 'Brightness 50%',
      'light.set_brightness_100': 'Brightness 100%',

      // === Door ===
      'door.title': 'Door Access',
      'door.subtitle': 'Smart lock status, access history, and remote control',
      'door.lock_state': 'Lock Status',
      'door.open_times': 'Opens Today',
      'door.latest_method': 'Latest Access Method',
      'door.ctrl_title': 'Remote Control',
      'door.ctrl_subtitle': 'Open a warm door for your family, or lock a safe home',
      'door.panel_open_label': 'Remote Unlock',
      'door.panel_open_desc': 'Unlock the door for family — let the sun and warmth enter',
      'door.panel_open_btn': 'Unlock Now',
      'door.panel_close_label': 'Remote Lock',
      'door.panel_close_desc': 'Lock the door — build a safe shield for everyone',
      'door.panel_close_btn': 'Lock Now',
      'door.status_ready_title': 'Door Control Service is Ready',
      'door.status_ready_desc': 'Connected, you can remotely open/lock the door anytime',
      'door.feedback_pending': 'Pending',
      'door.feedback_success': 'Sent Successfully',
      'door.feedback_fail': 'Send Failed',
      'door.feedback_sent': 'Sent',
      'door.feedback_success_open': '✅ Device responded, door is now open',
      'door.feedback_success_lock': '✅ Device responded, door is now locked',
      'door.feedback_ws_offline': 'WebSocket not connected, please retry',
      'door.feedback_ws_offline_hint': 'Please check browser network and retry',
      'door.feedback_sent_open': '📤 Command sent to MQTT (unlock), waiting for device response...',
      'door.feedback_sent_lock': '📤 Command sent to MQTT (lock), waiting for device response...',
      'door.feedback_timeout': '⚠️ Command sent to MQTT, but no device response within 10 seconds — please check device online status',
      'door.event_open': 'Door open event detected',
      'door.event_close': 'Door close event detected',
      'door.event_message': 'Door message received',
      'door.locked': 'Locked',
      'door.unlocked': 'Unlocked',
      'door.user_unknown': 'Unknown',
      'door.user_device': 'Device',
      'door.ctrl_method_unknown': 'Unknown',
      'door.no_record_short': 'No records',
      'door.wait_event': 'Waiting for access events...',

      // === AC ===
      'ac.title': 'Smart Air Conditioner',
      'ac.subtitle': 'Real-time AC status, remote temperature and mode control',
      'ac.power': 'Power',
      'ac.power_on': 'ON',
      'ac.power_off': 'OFF',
      'ac.target_temp': 'Target Temp',
      'ac.target_temp_badge': 'Target',
      'ac.mode': 'Running Mode',
      'ac.env_temp': 'Room Temp',
      'ac.ctrl_title': 'Remote Control',
      'ac.mode_cool': 'Cool',
      'ac.mode_heat': 'Heat',
      'ac.mode_dry': 'Dry',
      'ac.mode_fan': 'Fan',

      // === OLED ===
      'oled.title': 'OLED Display — Control Details',
      'oled.subtitle': 'Remote page switching and content update support',
      'oled.display_page': 'Display Page',
      'oled.page_main': 'Main Menu',
      'oled.page_temp': 'T & H',
      'oled.page_light': 'Light',
      'oled.page_gas': 'Gas',
      'oled.page_pir': 'PIR',
      'oled.switch_page': 'Switch Page',
      'oled.turn_on': 'Turn On Screen',
      'oled.turn_off': 'Turn Off Screen',
      'oled.screen_on': 'On',
      'oled.screen_off': 'Off',

      // === Message meta ===
      'msg.index': '#',
      'msg.module': 'Module',
      'msg.module_temp_humidity': 'T&H',
      'msg.module_gas': 'Gas',
      'msg.module_light': 'Light',
      'msg.module_door': 'Door',
      'msg.module_ac': 'AC',
      'msg.module_oled': 'OLED',
      'msg.time': 'Time',
      'msg.status': 'Status',

      // === 登录页 ===
      'auth.brand_title': 'OpenHarmony Home Control Center',
      'auth.brand_subtitle': 'A unified smart-home management platform powered by OpenHarmony',
      'auth.brand_tagline': 'Starting from today, let home know you better',
      'auth.welcome_back': 'Welcome Back',
      'auth.no_account_hint': 'No account yet? Join the smart home family, let home move with you.',
      'auth.ready_to_join': 'Ready to Join Us',
      'auth.have_account_hint': 'Already have an account? Sign in and enter your smart home control center.',
      'auth.tab_login': 'Login',
      'auth.tab_register': 'Register',
      'auth.form_login_title': 'Sign In',
      'auth.form_login_sub': 'Enter your username and password to access the smart home control center',
      'auth.form_register_title': 'Create Account',
      'auth.form_register_sub': 'Fill in your basic info to join the smart home control center',
      'auth.forgot_password': 'Forgot password?',
      'auth.btn_login_submit': 'Sign In',
      'auth.btn_register_submit': 'Sign Up',
      'auth.btn_login': 'Back to Sign In',
      'auth.btn_register': 'Sign Up Now',
      'auth.field_username': 'Username',
      'auth.field_password': 'Password',
      'auth.field_name': 'Name (optional)',
      'auth.field_confirm_password': 'Confirm password',
      'auth.hint_username': '3-20 letters / digits / underscores',
      'auth.hint_password': '8-32 chars, must contain uppercase, lowercase and digits',
      'auth.hint_password_login': 'Enter password (at least 8 chars)',
      'auth.hint_confirm_password': 'Confirm your password',
      'auth.hint_name': '1-20 letters / digits / spaces / underscores / hyphens',
      'auth.btn_login': 'L O G I N',
      'auth.btn_register': 'R E G I S T E R',
      'auth.info_have_account': 'Already have an account? Sign in',
      'auth.info_no_account': 'No account? Sign up now',
      'auth.tip_login_first': 'Please sign in before using',
      'auth.error_empty_username': 'Please enter username',
      'auth.error_invalid_username': 'Username must be 3-20 letters, digits or underscores',
      'auth.error_empty_password': 'Please enter password',
      'auth.error_password_length': 'Password must be at least 8 characters',
      'auth.error_invalid_password': 'Password 8-32 chars, must contain uppercase, lowercase and digits, allowed special chars: _ ! @ # $ % ^ & *',
      'auth.error_empty_confirm': 'Please confirm password',
      'auth.error_password_mismatch': 'The two passwords do not match',
      'auth.error_empty_name': 'Please enter name',
      'auth.error_invalid_name': 'Name 1-20 chars, only letters, digits, spaces, underscores and hyphens allowed',
      'auth.error_user_not_found': 'User not found, please register first',
      'auth.error_wrong_password': 'Wrong username or password',
      'auth.error_user_exists': 'This username is already registered, please sign in',
      'auth.error_storage_failed': 'Failed to save login state, please check browser privacy settings',
      'auth.success_registered': 'Registered successfully! Redirecting to sign in...',
      'auth.success_logged_in': 'Welcome back!',

      // === Router guard ===
      'router.auth_required': 'Please sign in first',
    }
  }

  const DEFAULT_LOCALE = 'zh-CN'
  const STORAGE_KEY = 'i18n_locale'

  function getBrowserLocale() {
    try {
      const lang = (navigator.language || navigator.userLanguage || '').toLowerCase()
      if (lang.startsWith('zh')) return 'zh-CN'
      if (lang.startsWith('en')) return 'en-US'
      return DEFAULT_LOCALE
    } catch (e) { return DEFAULT_LOCALE }
  }

  function getStoredLocale() {
    try { return localStorage.getItem(STORAGE_KEY) || null } catch (e) { return null }
  }

  function setStoredLocale(locale) {
    try { localStorage.setItem(STORAGE_KEY, locale) } catch (e) {}
  }

  // 简易模板字符串支持 {var} 替换
  function interpolate(str, params) {
    if (str === undefined || str === null) return ''
    if (!params) return str
    return str.replace(/\{(\w+)\}/g, function(match, key) {
      return (params[key] !== undefined) ? params[key] : match
    })
  }

  let currentLocale = getStoredLocale() || getBrowserLocale()
  if (!locales[currentLocale]) currentLocale = DEFAULT_LOCALE

  const I18N = {
    getLocale: function() { return currentLocale },
    setLocale: function(locale) {
      if (!locales[locale]) locale = DEFAULT_LOCALE
      currentLocale = locale
      setStoredLocale(locale)
      if (window.I18N_CHANGE_LISTENERS) {
        window.I18N_CHANGE_LISTENERS.forEach(function(fn) {
          try { fn(locale) } catch (e) {}
        })
      }
    },
    getAvailableLocales: function() {
      return [
        { code: 'zh-CN', label: '简体中文' },
        { code: 'en-US', label: 'English' }
      ]
    },
    t: function(key, params) {
      const dict = locales[currentLocale] || locales[DEFAULT_LOCALE]
      const fallback = locales[DEFAULT_LOCALE]
      const value = (dict && dict[key]) || (fallback && fallback[key])
      if (value === undefined || value === null) return key
      return interpolate(value, params)
    },
    // 兼容快捷方式
    translate: function(key, params) { return this.t(key, params) }
  }

  window.I18N = I18N
  window.I18N_CHANGE_LISTENERS = []
  window.t = function(key, params) { return I18N.t(key, params) }
})()
