const routes = [
  { path: '/', name: 'Home', component: HomePage },
  { path: '/raw', name: 'RawMessages', component: RawMessages },
  { path: '/parsed', name: 'ParsedData', component: ParsedData },
  { path: '/device', name: 'DeviceHub', component: DeviceHub },
  { path: '/device/aht20', name: 'SensorAHT20', component: SensorAHT20 },
  { path: '/device/motor', name: 'MotorPWM', component: MotorPWM },
  { path: '/device/light', name: 'LightSensor', component: LightSensor },
  { path: '/device/gas', name: 'GasSensorMQ2', component: GasSensorMQ2 },
  { path: '/device/pir', name: 'PirSensor', component: PirSensor },
  { path: '/device/oled', name: 'OledDisplay', component: OledDisplay }
]

const router = VueRouter.createRouter({
  history: VueRouter.createWebHistory(),
  routes
})

const App = Vue.defineComponent({
  template: `
    <div class="app-container">
      <app-header />
      <main class="main-content">
        <router-view />
      </main>
    </div>
  `,
  components: {
    'app-header': AppHeader
  }
})

const app = Vue.createApp(App)
app.use(router)
app.mount('#app')
