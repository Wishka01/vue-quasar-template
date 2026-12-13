const swipeDistance = 38;

/**
 * Comprueba si el evento pertenece a una acción interactiva del aviso.
 * @param event Evento originado dentro del aviso.
 * @return Si la acción debe recibir su propio clic.
 */
function isAction(event: Event): boolean {
  return (
    event.target instanceof Element && Boolean(event.target.closest('button, a, [role="button"]'))
  );
}

/**
 * Prepara los gestos de descarte para una instancia de aviso.
 * @param dismiss Cierra el aviso actual.
 * @return Atributos de interacción para la superficie del aviso.
 */
export function notificationGestures(dismiss: () => void) {
  let lastPointerType = '';
  let drag: { id: number; x: number; y: number; surface: HTMLElement } | undefined;

  return {
    /**
     * Cierra con clic en la superficie cuando se usa un puntero de escritorio.
     * @param event Clic recibido por el aviso.
     */
    onClick(event: MouseEvent) {
      if (!isAction(event) && lastPointerType !== 'touch' && lastPointerType !== 'pen') dismiss();
    },
    /**
     * Inicia el gesto táctil y captura el puntero para seguirlo fuera del aviso.
     * @param event Contacto inicial del puntero.
     */
    onPointerdown(event: PointerEvent) {
      lastPointerType = event.pointerType;
      if (!event.isPrimary || !['touch', 'pen'].includes(event.pointerType) || isAction(event))
        return;
      const surface = event.currentTarget as HTMLElement;
      surface.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, surface };
    },
    /**
     * Mueve el aviso en la dirección del gesto.
     * @param event Posición actual del puntero.
     */
    onPointermove(event: PointerEvent) {
      if (drag?.id !== event.pointerId) return;
      drag.surface.style.translate = `${event.clientX - drag.x}px ${event.clientY - drag.y}px`;
    },
    /**
     * Descarta el aviso si el gesto superó la distancia mínima en cualquier dirección.
     * @param event Posición final del puntero.
     */
    onPointerup(event: PointerEvent) {
      if (drag?.id !== event.pointerId) return;
      const distance = Math.hypot(event.clientX - drag.x, event.clientY - drag.y);
      drag.surface.style.translate = '';
      drag = undefined;
      if (distance >= swipeDistance) dismiss();
    },
    /**
     * Restablece la posición cuando el sistema cancela el gesto.
     * @param event Evento de cancelación del puntero.
     */
    onPointercancel(event: PointerEvent) {
      if (drag?.id !== event.pointerId) return;
      drag.surface.style.translate = '';
      drag = undefined;
    },
  };
}
