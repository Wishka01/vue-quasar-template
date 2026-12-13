import { defineBoot } from '#q-app';
import { Core } from '../core/core';

/**
 * Valida la configuración y compone los servicios antes de sus consumidores.
 */
export default defineBoot(() => {
  Core.initialize();
});
