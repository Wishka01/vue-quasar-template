import BasicConfirmDialog, { type ConfirmOptions } from '../components/BasicConfirmDialog.vue';
import { Dialog, Loading, Notify, type QNotifyCreateOptions } from 'quasar';
import { notificationGestures } from './notification-gestures';

/**
 * Centraliza notificaciones, diálogos e indicadores de carga globales.
 */
export class UiService {
  private static instance: UiService | null = null;
  private notifications = new Set<() => void>();

  private readonly DEFAULT_NOTIFICATION_PARAMETERS: Partial<QNotifyCreateOptions> = {
    progress: true,
    position: 'bottom-right',
    timeout: 3000,
  };

  /**
   * Reserva la construcción para la instancia compartida del servicio.
   */
  private constructor() {}

  /**
   * Obtiene la instancia compartida del servicio de interfaz.
   * @return Instancia compartida del servicio de interfaz.
   */
  static getInstance(): UiService {
    UiService.instance ??= new UiService();
    return UiService.instance;
  }

  /**
   * Muestra una notificación de Quasar.
   * @param options Configuración de la notificación.
   * @return Función que cierra la notificación.
   */
  notify(options: QNotifyCreateOptions): () => void {
    const dismiss = Notify.create({
      ...options,
      attrs: { role: 'status', ...options.attrs, ...notificationGestures(() => dismiss()) },
      classes: ['app-notification', options.classes].filter(Boolean).join(' '),
      actions: [
        ...(options.actions ?? []),
        {
          icon: 'close',
          dense: true,
          size: 'sm',
          class: 'app-notification-close',
          color: options.textColor ?? (options.type === 'warning' ? 'dark' : 'white'),
          'aria-label': 'Cerrar aviso',
        },
      ],
      onDismiss: () => {
        this.notifications.delete(dismiss);
        options.onDismiss?.();
      },
    });

    this.notifications.add(dismiss);

    return () => {
      dismiss();
      this.notifications.delete(dismiss);
    };
  }

  /**
   * Cierra todas las notificaciones activas.
   */
  clear(): void {
    this.notifications.forEach((dismiss) => dismiss());
    this.notifications.clear();
  }

  /**
   * Muestra una notificación positiva.
   * @param message Mensaje que se muestra al usuario.
   * @param parameters Ajustes opcionales del aviso.
   * @return Función que cierra la notificación.
   */
  success(message: string, parameters?: Partial<QNotifyCreateOptions>): () => void {
    return this.notify({
      type: 'positive',
      message,
      ...this.DEFAULT_NOTIFICATION_PARAMETERS,
      ...parameters,
    });
  }

  /**
   * Muestra una notificación negativa.
   * @param message Mensaje que se muestra al usuario.
   * @param parameters Ajustes opcionales del aviso.
   * @return Función que cierra la notificación.
   */
  error(message: string, parameters?: Partial<QNotifyCreateOptions>): () => void {
    if (!message) return () => undefined;
    return this.notify({
      type: 'negative',
      message,
      ...this.DEFAULT_NOTIFICATION_PARAMETERS,
      ...parameters,
    });
  }

  /**
   * Muestra una notificación informativa.
   * @param message Mensaje que se muestra al usuario.
   * @param parameters Ajustes opcionales del aviso.
   * @return Función que cierra la notificación.
   */
  info(message: string, parameters?: Partial<QNotifyCreateOptions>): () => void {
    return this.notify({
      type: 'info',
      color: 'blue-6',
      message,
      ...this.DEFAULT_NOTIFICATION_PARAMETERS,
      ...parameters,
    });
  }

  /**
   * Advierte sobre un resultado que requiere atención del operador.
   * @param message Mensaje de advertencia.
   * @return Función que cierra el aviso.
   */
  warning(message: string): () => void {
    return this.notify({ ...this.DEFAULT_NOTIFICATION_PARAMETERS, type: 'warning', message });
  }

  /**
   * Muestra un diálogo de confirmación y resuelve la decisión del usuario.
   *
   * @param message Mensaje de confirmación.
   * @param title Título del diálogo.
   * @param options Configuración adicional del diálogo.
   *
   * @return Verdadero cuando el usuario confirma la acción.
   */
  confirm(
    title = 'Confirm',
    message: string | string[],
    options: ConfirmOptions = {},
  ): Promise<boolean> {
    return new Promise((resolve) => {
      let settled = false;

      /**
       * Resuelve el resultado una sola vez ante los eventos del diálogo.
       * @param result Decisión explícita del operador.
       */
      const finish = (result: boolean) => {
        if (settled) return;

        settled = true;
        resolve(result);
      };

      Dialog.create({
        component: BasicConfirmDialog,

        componentProps: {
          title,
          content: message,

          cancelLabel: options.cancelLabel ?? 'Cancelar',

          confirmLabel: options.confirmLabel ?? 'Confirmar',

          persistent: options.persistent ?? true,

          styles: options.styles,
        },
      })
        .onOk(() => finish(true))
        .onCancel(() => finish(false))
        .onDismiss(() => finish(false));
    });
  }

  /**
   * Muestra el indicador de carga global.
   * @param message Mensaje de carga opcional.
   */
  showLoading(message?: string): void {
    Loading.show(message ? { message } : undefined);
  }

  /**
   * Oculta el indicador de carga global.
   */
  hideLoading(): void {
    Loading.hide();
  }
}
