export interface PublicConfig {
  appName: string;
  apiBasePath: string;
  sessionMode: 'demo' | 'api';
}

export class ConfigService {
  private static instance: ConfigService | undefined;
  private _current: Readonly<PublicConfig> | undefined;

  /**
   * Reserva la construcción para la instancia compartida.
   */
  private constructor() {}

  /**
   * Obtiene la configuración compartida del frontend.
   * @return Instancia del servicio de configuración.
   */
  static getInstance(): ConfigService {
    ConfigService.instance ??= new ConfigService();
    return ConfigService.instance;
  }

  /**
   * Valida la configuración pública antes de iniciar el transporte.
   */
  initialize(): void {
    if (this._current) return;

    const apiBasePath = (import.meta.env.VITE_API_BASE_PATH ?? '/api/v1').trim().replace(/\/$/, '');
    if (!/^\/[a-z\d_-]+(?:\/[a-z\d_-]+)*$/i.test(apiBasePath)) {
      throw new Error('VITE_API_BASE_PATH debe ser una ruta del mismo origen, como /api/v1.');
    }

    const sessionMode = import.meta.env.VITE_SESSION_MODE ?? 'demo';
    if (sessionMode !== 'demo' && sessionMode !== 'api')
      throw new Error('VITE_SESSION_MODE debe ser demo o api.');

    const appName = import.meta.env.VITE_APP_NAME?.trim() || 'Plantilla Quasar';
    this._current = Object.freeze({ appName, apiBasePath, sessionMode });
  }

  /**
   * Entrega los valores públicos del arranque.
   * @return Configuración validada de solo lectura.
   */
  get current(): Readonly<PublicConfig> {
    if (!this._current)
      throw new Error('La configuración debe inicializarse antes de usar la API.');
    return this._current;
  }
}
