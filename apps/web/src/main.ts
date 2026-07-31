import { createPinia } from 'pinia';
import { createApp } from 'vue';

import App from './App.vue';
import router from './router';

import '@/assets/styles/tokens.css';
import '@/assets/styles/typography.css';
import '@/assets/styles/base.css';

import { setUnauthorizedHandler } from '@/services/http';
import { useAuthStore } from '@/stores/auth';

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);
app.use(router);

/**
 * Hook global de FE-3: un `401` en cualquier llamada bajo `/admin` limpia la
 * sesion y lleva al login conservando la ruta de vuelta. Se registra aqui, y
 * no dentro de `http.ts`, para no acoplar la capa de servicios al router.
 */
setUnauthorizedHandler(() => {
  const auth = useAuthStore(pinia);
  auth.clear();

  const current = router.currentRoute.value;
  if (current.path.startsWith('/admin') && current.name !== 'admin-login') {
    void router.replace({ path: '/admin/login', query: { redirect: current.fullPath } });
  }
});

app.mount('#app');
