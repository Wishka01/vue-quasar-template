import { ApiError } from '../../core/api';
import { Core } from '../../core/core';
import { createSession, deleteSession, fetchSession } from './session.backend';
import type { SignInResult, UserSummary } from './session.models';

/**
 * Recupera una sesión existente para reanudar la vista del operador.
 * @return Usuario autenticado, si existe una sesión vigente.
 */
async function currentUser(): Promise<UserSummary | undefined> {
  try {
    const { user } = await fetchSession();
    return user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return undefined;
    throw error;
  }
}

/**
 * Inicia o reintenta la recuperación de la identidad en el servicio compartido.
 * @return Promesa de la restauración activa.
 */
export function restoreCurrentSession(): Promise<void> {
  return Core.getInstance().auth.restore(currentUser);
}

/**
 * Valida credenciales en el límite del cliente y solicita una sesión.
 * @param email Correo indicado por el operador.
 * @param password Contraseña indicada por el operador.
 * @return Acceso confirmado o código de rechazo aprovechable por el formulario.
 */
export async function signIn(email: string, password: string): Promise<SignInResult> {
  const normalizedEmail = email.trim();
  if (!normalizedEmail || normalizedEmail.length > 254 || !password || password.length > 256) {
    return { ok: false, code: 'invalid_input' };
  }

  try {
    const { user } = await createSession(normalizedEmail, password);
    return { ok: true, user };
  } catch (error) {
    if (error instanceof ApiError && error.code === 'invalid_credentials')
      return { ok: false, code: error.code };
    throw error;
  }
}

/**
 * Revoca la sesión en el servidor.
 */
export async function signOut(): Promise<void> {
  await deleteSession();
}
