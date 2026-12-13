import { defineBoot } from '#q-app';
import { i18n } from '../core/i18n';

/**
 * Registra las traducciones antes de montar las vistas.
 */
export default defineBoot(({ app }) => {
  app.use(i18n);
});
