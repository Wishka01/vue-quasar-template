import { defineBoot } from '#q-app';
import { QDialog, QIcon, QSpinner, QTooltip } from 'quasar';

/**
 * Registra los componentes compartidos por las vistas y los diálogos.
 */
export default defineBoot(({ app }) => {
  app.component('QDialog', QDialog);
  app.component('QIcon', QIcon);
  app.component('QSpinner', QSpinner);
  app.component('QTooltip', QTooltip);
});
