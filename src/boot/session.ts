import { defineBoot } from '#q-app';
import { Core } from '../core/core';
import { restoreCurrentSession } from '../modules/session';

/**
 * Inicia la restauración cuando la plantilla está conectada a una API.
 */
export default defineBoot(() => {
  if (Core.getInstance().config.current.sessionMode === 'api') void restoreCurrentSession();
});
