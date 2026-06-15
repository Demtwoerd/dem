const routes = [
  { path: '/', name: 'Home', component: HomePage },
  { path: '/raw', name: 'RawMessages', component: RawMessages },
  { path: '/parsed', name: 'ParsedData', component: ParsedData }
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
