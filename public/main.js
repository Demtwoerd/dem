const { createApp, ref, computed, onMounted, onUnmounted, defineComponent } = Vue
const { createRouter, createWebHistory, useRoute } = VueRouter

const routes = [
  { path: '/', name: 'Home', component: HomePage },
  { path: '/raw', name: 'RawMessages', component: RawMessages },
  { path: '/parsed', name: 'ParsedData', component: ParsedData }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

const App = defineComponent({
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

const app = createApp(App)
app.use(router)
app.mount('#app')
