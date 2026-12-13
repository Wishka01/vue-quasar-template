import { defineConfig } from '#q-app';

/**
 * Define el arranque web y los plugins compartidos de la plantilla.
 * @return Configuración de la SPA de Quasar.
 */
export default defineConfig(() => ({
  boot: ['core', 'components', 'i18n', 'session'],
  css: ['app.scss'],
  extras: ['roboto-font', 'material-icons'],
  build: {
    typescript: { strict: true },
    vueRouterMode: 'hash',
  },
  devServer: { open: false },
  framework: {
    plugins: ['Dialog', 'Loading', 'Notify'],
  },
}));
