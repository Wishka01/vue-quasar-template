import { ConfigService } from './config';

export class ApiError extends Error {
  status: number;
  code: string;

  /**
   * Identifica una respuesta de error de la API.
   * @param status Estado HTTP de la respuesta.
   * @param code Código estable disponible para la interfaz.
   */
  constructor(status: number, code: string) {
    super(code);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export class ApiService {
  private static instance: ApiService | undefined;

  /**
   * Reserva la creación del servicio para la composición de Core.
   */
  private constructor() {}

  /**
   * Obtiene el servicio compartido de transporte.
   * @return Instancia de la API del proyecto.
   */
  static getInstance(): ApiService {
    ApiService.instance ??= new ApiService();
    return ApiService.instance;
  }

  /**
   * Solicita un recurso de la API del mismo origen con la sesión del navegador.
   * @param path Ruta relativa a la API versionada.
   * @param options Método, cuerpo o señal de cancelación de la solicitud.
   * @return Respuesta JSON del contrato, o undefined para una respuesta sin cuerpo.
   */
  async request<Output>(path: string, options: RequestInit = {}): Promise<Output> {
    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json');
    if (options.body) headers.set('Content-Type', 'application/json');

    const { apiBasePath } = ConfigService.getInstance().current;
    const response = await fetch(`${apiBasePath}${path}`, {
      ...options,
      headers,
      credentials: 'same-origin',
    });
    if (!response.ok) {
      const body: { code?: string } = await response.json().catch(() => ({}));
      throw new ApiError(response.status, body.code ?? 'unexpected_response');
    }

    if (response.status === 204) return undefined as Output;
    return response.json() as Promise<Output>;
  }
}
