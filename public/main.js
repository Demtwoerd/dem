const routes = [
  { path: '/', name: 'Home', component: HomePage },
  { path: '/device', name: 'DeviceHub', component: DeviceHub },
  { path: '/device/temp-humidity', name: 'TempHumidityModule', component: TempHumidityModule },
  { path: '/device/gas', name: 'GasModule', component: GasModule },
  { path: '/device/light', name: 'LightModule', component: LightModule },
  { path: '/device/door', name: 'DoorModule', component: DoorModule },
  { path: '/device/ac', name: 'AcModule', component: AcModule }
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
