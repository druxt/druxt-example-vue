import Vue from 'vue'
import Vuex from 'vuex'
import VueRouter from 'vue-router'

import { DruxtClient, DruxtStore } from 'druxt'

import App from './App.vue'
import Planner from './pages/Planner.vue'
import NotFound from './pages/NotFound.vue'
import plan from './store/plan'

import './assets/css/main.css'

Vue.use(Vuex)
Vue.use(VueRouter)

// Every Drupal request goes to this app's own origin, and the server in
// front of it (Vite's proxy, in development) passes it on to Drupal.
const druxt = new DruxtClient(window.location.origin)

const store = new Vuex.Store({
  modules: { plan },
})
// Druxt's store reads Drupal through the client it finds on `$druxt`, which a
// Nuxt site gets from the Druxt module.
store.$druxt = druxt
DruxtStore({ store })

const router = new VueRouter({
  mode: 'history',
  routes: [
    { path: '/', component: Planner },
    { path: '*', component: NotFound },
  ],
})

new Vue({
  el: '#app',
  store,
  router,
  render: (h) => h(App),
})
