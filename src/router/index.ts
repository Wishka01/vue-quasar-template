import { defineRouter } from '#q-app';
import { createRouter, createWebHashHistory } from 'vue-router';
import routes from './routes';

/**
 * Crea el router SPA con rutas válidas en un alojamiento estático.
 * @return Instancia de Vue Router para el arranque de Quasar.
 */
export default defineRouter(function createApplicationRouter() {
  return createRouter({
    history: createWebHashHistory(import.meta.env.QUASAR_VUE_ROUTER_BASE),
    routes,
  });
});
