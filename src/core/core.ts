import { ApiService } from './api';
import { AuthService } from './auth';
import { ConfigService } from './config';
import { CookiesService } from './cookies';
import { StorageService } from './storage';
import { UiService } from './ui';

export class Core {
  private static instance: Core | undefined;

  readonly api: ApiService;
  readonly auth: AuthService;
  readonly config: ConfigService;
  readonly cookies: CookiesService;
  readonly storage: StorageService;
  readonly ui: UiService;

  /**
   * Conserva una única referencia a cada servicio de infraestructura.
   */
  private constructor() {
    this.config = ConfigService.getInstance();
    this.config.initialize();

    this.api = ApiService.getInstance();
    this.auth = AuthService.getInstance();
    this.cookies = CookiesService.getInstance();
    this.storage = StorageService.getInstance();
    this.ui = UiService.getInstance();
  }

  /**
   * Obtiene o compone los servicios compartidos de la aplicación.
   * @return Instancia compartida de Core.
   */
  static getInstance(): Core {
    if (!Core.instance) throw new Error('Core debe inicializarse antes de montar la aplicación.');
    return Core.instance;
  }

  /**
   * Compone los servicios de arranque de manera idempotente.
   */
  static initialize(): void {
    Core.instance ??= new Core();
  }
}
