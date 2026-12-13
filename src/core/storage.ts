const preferenceStoragePrefix = 'quasar_starter:preferences:';

export type PreferenceValue =
  string | number | boolean | null | PreferenceValue[] | { [key: string]: PreferenceValue };

export class StorageService {
  private static instance: StorageService | undefined;

  /**
   * Reserva la construcción para la instancia compartida.
   */
  private constructor() {}

  /**
   * Obtiene el almacenamiento local de preferencias de la aplicación.
   * @return Instancia única del servicio de almacenamiento.
   */
  static getInstance(): StorageService {
    StorageService.instance ??= new StorageService();
    return StorageService.instance;
  }

  /**
   * Lee una preferencia. Su consumidor valida la forma del valor leído.
   * @param key Identificador de la preferencia.
   * @return Valor deserializado o undefined cuando la clave está ausente.
   */
  read(key: string): unknown {
    const value = window.localStorage.getItem(`${preferenceStoragePrefix}${key}`);
    return value === null ? undefined : JSON.parse(value);
  }

  /**
   * Guarda una preferencia serializable para el navegador actual.
   * @param key Identificador de la preferencia.
   * @param value Valor JSON que se va a conservar.
   */
  write(key: string, value: PreferenceValue): void {
    window.localStorage.setItem(`${preferenceStoragePrefix}${key}`, JSON.stringify(value));
  }

  /**
   * Elimina una preferencia sin afectar otras claves del navegador.
   * @param key Identificador de la preferencia.
   */
  remove(key: string): void {
    window.localStorage.removeItem(`${preferenceStoragePrefix}${key}`);
  }
}
