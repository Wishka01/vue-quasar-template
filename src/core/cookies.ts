const preferenceCookiePrefix = 'quasar_starter_pref_';

/**
 * Resuelve el nombre exclusivo de una cookie de preferencias.
 * @param key Identificador de la preferencia.
 * @return Nombre que puede usarse en document.cookie.
 */
function preferenceCookieName(key: string): string {
  if (!/^[a-z\d_-]+$/i.test(key))
    throw new Error('La clave de la cookie de preferencia no es válida.');
  return `${preferenceCookiePrefix}${key}`;
}

export class CookiesService {
  private static instance: CookiesService | undefined;

  /**
   * Reserva la construcción para la instancia compartida.
   */
  private constructor() {}

  /**
   * Obtiene el adaptador de cookies de preferencias.
   * @return Instancia única del servicio de cookies.
   */
  static getInstance(): CookiesService {
    CookiesService.instance ??= new CookiesService();
    return CookiesService.instance;
  }

  /**
   * Lee una preferencia guardada en una cookie de cliente.
   * @param key Identificador de la preferencia.
   * @return Valor almacenado, si existe.
   */
  get(key: string): string | undefined {
    const prefix = `${preferenceCookieName(key)}=`;
    const entry = document.cookie
      .split(';')
      .map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith(prefix));
    return entry === undefined ? undefined : decodeURIComponent(entry.slice(prefix.length));
  }

  /**
   * Guarda una preferencia de cliente en el origen actual.
   * @param key Identificador de la preferencia.
   * @param value Valor de texto de la preferencia.
   * @param maxAgeSeconds Duración opcional en segundos. Cero elimina la cookie.
   */
  set(key: string, value: string, maxAgeSeconds?: number): void {
    if (
      maxAgeSeconds !== undefined &&
      (!Number.isSafeInteger(maxAgeSeconds) || maxAgeSeconds < 0)
    ) {
      throw new Error(
        'La duración de la cookie debe expresarse en segundos enteros y no negativos.',
      );
    }

    const attributes = ['Path=/', 'SameSite=Lax'];
    if (window.location.protocol === 'https:') attributes.push('Secure');
    if (maxAgeSeconds !== undefined) attributes.push(`Max-Age=${maxAgeSeconds}`);

    document.cookie = `${preferenceCookieName(key)}=${encodeURIComponent(value)}; ${attributes.join('; ')}`;
  }

  /**
   * Elimina una cookie de preferencias del cliente.
   * @param key Identificador de la preferencia.
   */
  remove(key: string): void {
    this.set(key, '', 0);
  }
}
