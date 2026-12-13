import { shallowReadonly, shallowRef } from 'vue';
import type { UserSummary } from '../modules/session/session.models';

export type SessionState =
  | { status: 'pending' }
  | { status: 'anonymous' }
  | { status: 'unavailable' }
  | { status: 'authenticated'; user: UserSummary };

type SessionLoader = () => Promise<UserSummary | undefined>;

export class AuthService {
  private static instance: AuthService | undefined;
  private _state = shallowRef<SessionState>({ status: 'pending' });
  private _restoration: Promise<void> | undefined;
  private _revision = 0;
  readonly state = shallowReadonly(this._state);

  /**
   * Reserva la construcción para la instancia compartida.
   */
  private constructor() {}

  /**
   * Obtiene el estado compartido de autenticación.
   * @return Instancia única del servicio de autenticación.
   */
  static getInstance(): AuthService {
    AuthService.instance ??= new AuthService();
    return AuthService.instance;
  }

  /**
   * Comparte una sola consulta de restauración entre llamadores concurrentes.
   * @param load Consulta que devuelve la identidad vigente, si existe.
   * @return Promesa que finaliza después de publicar el estado de la sesión.
   */
  restore(load: SessionLoader): Promise<void> {
    if (this._restoration) return this._restoration;

    const revision = ++this._revision;
    this._state.value = { status: 'pending' };
    this._restoration = this.resolveRestoration(load, revision);
    return this._restoration;
  }

  /**
   * Publica una sesión abierta e invalida una restauración anterior.
   * @param user Identidad pública devuelta al iniciar sesión.
   */
  setUser(user: UserSummary): void {
    this.replaceState({ status: 'authenticated', user });
  }

  /**
   * Limpia la identidad después de una expiración o un cierre de sesión.
   */
  clear(): void {
    this.replaceState({ status: 'anonymous' });
  }

  /**
   * Resuelve la restauración y descarta respuestas de una sesión anterior.
   * @param load Consulta del estado de sesión en el servidor.
   * @param revision Revisión vigente al iniciar la consulta.
   */
  private async resolveRestoration(load: SessionLoader, revision: number): Promise<void> {
    try {
      const user = await Promise.resolve().then(load);
      if (revision === this._revision) {
        this._state.value = user ? { status: 'authenticated', user } : { status: 'anonymous' };
      }
    } catch {
      if (revision === this._revision) this._state.value = { status: 'unavailable' };
    } finally {
      if (revision === this._revision) this._restoration = undefined;
    }
  }

  /**
   * Reemplaza el estado tras un cambio de identidad explícito.
   * @param state Nuevo estado confirmado de la sesión.
   */
  private replaceState(state: SessionState): void {
    ++this._revision;
    this._restoration = undefined;
    this._state.value = state;
  }
}
