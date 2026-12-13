import { Core } from '../../core/core';
import type { UserSummary } from './session.models';

/**
 * Consulta la sesión que acompaña a la solicitud del navegador.
 * @return Identidad pública devuelta por la API.
 */
export function fetchSession() {
  return Core.getInstance().api.request<{ user: UserSummary }>('/session');
}

/**
 * Envía las credenciales para abrir una sesión en el servidor.
 * @param email Correo normalizado del operador.
 * @param password Contraseña ingresada.
 * @return Identidad pública de la sesión creada.
 */
export function createSession(email: string, password: string) {
  return Core.getInstance().api.request<{ user: UserSummary }>('/session', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

/**
 * Revoca la sesión vigente en el servidor.
 * @return Promesa resuelta al recibir la confirmación de cierre.
 */
export function deleteSession() {
  return Core.getInstance().api.request<void>('/session', { method: 'DELETE' });
}
