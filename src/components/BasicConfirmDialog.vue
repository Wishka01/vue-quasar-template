<template>
  <q-dialog
    ref="dialogRef"
    :persistent="props.persistent"
    :aria-labelledby="titleId"
    :aria-describedby="contentId"
    @hide="onDialogHide"
  >
    <div class="basic-confirm-dialog" :style="buildDialogStyles()">
      <div v-if="props.title" class="dialog-header" :style="buildHeaderStyles()">
        <span :id="titleId" class="dialog-title">
          {{ props.title }}
        </span>
      </div>

      <div
        v-if="contentItems.length"
        :id="contentId"
        class="dialog-content"
        :style="buildContentStyles()"
      >
        <p v-for="(content, index) in contentItems" :key="`dialog_content_${index}`">
          {{ content }}
        </p>
      </div>

      <div class="dialog-actions" :style="buildActionsStyles()">
        <button
          v-if="props.showCancel"
          type="button"
          class="dialog-btn cancel-btn"
          autofocus
          :style="buildCancelButtonStyles()"
          @click="onCancel"
        >
          {{ props.cancelLabel }}
        </button>

        <button
          v-if="props.showConfirm"
          type="button"
          class="dialog-btn confirm-btn"
          :style="buildConfirmButtonStyles()"
          :disabled="props.confirmDisabled"
          @click="onConfirm"
        >
          {{ props.confirmLabel }}
        </button>
      </div>
    </div>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';

import { useDialogPluginComponent } from 'quasar';

const titleId = useId();
const contentId = useId();

export interface ConfirmOptions {
  persistent?: boolean;

  cancelLabel?: string;
  confirmLabel?: string;

  styles?: BasicConfirmDialogStyles;
}

export interface ConfirmDialogStyles {
  width?: string;
  minWidth?: string;
  maxWidth?: string;

  borderRadius?: string;
  padding?: string;
}

export interface ConfirmDialogHeaderStyles {
  fontSize?: string;
  fontWeight?: string;
  padding?: string;
}

export interface ConfirmDialogContentStyles {
  fontSize?: string;
  lineHeight?: string;
  padding?: string;
}

export interface ConfirmDialogActionsStyles {
  gap?: string;
  padding?: string;
}

export interface ConfirmDialogButtonStyles {
  width?: string;
  height?: string;

  fontSize?: string;
  fontWeight?: string;

  borderWidth?: string;
  borderRadius?: string;

  padding?: string;
  backgroundColor?: string;
}

export interface BasicConfirmDialogStyles {
  dialog?: ConfirmDialogStyles;
  header?: ConfirmDialogHeaderStyles;
  content?: ConfirmDialogContentStyles;
  actions?: ConfirmDialogActionsStyles;

  cancelButton?: ConfirmDialogButtonStyles;
  confirmButton?: ConfirmDialogButtonStyles;
}

export interface BasicConfirmDialogProps {
  title?: string;

  /**
   * Puede recibirse un único contenido o múltiples párrafos.
   */
  content?: string | string[];

  cancelLabel?: string;
  confirmLabel?: string;

  /**
   * Cuando es true, el diálogo solamente puede cerrarse
   * mediante una acción explícita.
   *
   * No se cierra haciendo click fuera ni con ESC.
   */
  persistent?: boolean;

  showCancel?: boolean;
  showConfirm?: boolean;

  confirmDisabled?: boolean;

  styles?: BasicConfirmDialogStyles;
}

const STYLES_FIELD_MAP: Record<string, string> = {
  width: 'width',
  minWidth: 'min-width',
  maxWidth: 'max-width',

  height: 'height',

  fontSize: 'font-size',
  fontWeight: 'font-weight',
  lineHeight: 'line-height',

  borderWidth: 'border-width',
  borderRadius: 'border-radius',

  padding: 'padding',
  gap: 'gap',

  backgroundColor: 'background-color',
};

const props = withDefaults(defineProps<BasicConfirmDialogProps>(), {
  title: 'Confirmar acción',
  content: '',
  cancelLabel: 'Cancelar',
  confirmLabel: 'Confirmar',

  persistent: true,

  showCancel: true,
  showConfirm: true,

  confirmDisabled: false,
});

defineEmits([...useDialogPluginComponent.emits]);

const { dialogRef, onDialogHide, onDialogOK, onDialogCancel } = useDialogPluginComponent();

const contentItems = computed<string[]>(() => {
  if (!props.content) return [];

  if (Array.isArray(props.content)) return props.content;

  return [props.content];
});

/**
 * Confirma la acción si el botón está habilitado.
 */
function onConfirm() {
  if (props.confirmDisabled) return;

  onDialogOK();
}

/**
 * Cierra la confirmación y comunica la cancelación al llamador.
 */
function onCancel() {
  onDialogCancel();
}

/**
 * Construye los estilos de la superficie del diálogo.
 * @return Declaraciones CSS del contenedor.
 */
function buildDialogStyles(): string {
  return generateStyles(props.styles?.dialog);
}

/**
 * Construye los estilos del encabezado.
 * @return Declaraciones CSS del encabezado.
 */
function buildHeaderStyles(): string {
  return generateStyles(props.styles?.header);
}

/**
 * Construye los estilos del contenido explicativo.
 * @return Declaraciones CSS del cuerpo.
 */
function buildContentStyles(): string {
  return generateStyles(props.styles?.content);
}

/**
 * Construye los estilos de la zona de acciones.
 * @return Declaraciones CSS de la zona de botones.
 */
function buildActionsStyles(): string {
  return generateStyles(props.styles?.actions);
}

/**
 * Construye los estilos del botón de cancelación.
 * @return Declaraciones CSS del botón.
 */
function buildCancelButtonStyles(): string {
  return generateStyles(props.styles?.cancelButton);
}

/**
 * Construye los estilos del botón de confirmación.
 * @return Declaraciones CSS del botón.
 */
function buildConfirmButtonStyles(): string {
  return generateStyles(props.styles?.confirmButton);
}

/**
 * Convierte las propiedades admitidas en declaraciones de estilo.
 * @param styles Personalización declarada por el consumidor.
 * @return Declaraciones CSS en línea.
 */
function generateStyles(styles?: Record<string, string> | object): string {
  if (!styles) return '';

  const generatedStyles: string[] = [];

  Object.entries(styles).forEach(([style, value]) => {
    if (!value) return;

    const styleName = STYLES_FIELD_MAP[style];

    if (!styleName) return;

    generatedStyles.push(`${styleName}: ${value};`);
  });

  return generatedStyles.join(' ');
}
</script>

<style scoped lang="scss">
.basic-confirm-dialog {
  width: 420px;
  max-width: calc(100vw - 32px);

  display: flex;
  flex-direction: column;

  background-color: var(--app-surface);

  border: 1px solid var(--app-border-strong);
  border-radius: var(--radius-surface, 12px);

  box-shadow:
    0 4px 12px rgba(0, 0, 0, 0.08),
    0 12px 32px rgba(0, 0, 0, 0.08);

  overflow: hidden;

  .dialog-header {
    width: 100%;

    padding: 20px 20px 0 20px;

    .dialog-title {
      color: var(--app-text);

      font-size: 1rem;
      font-weight: 600;
    }
  }

  .dialog-content {
    width: 100%;

    padding: 20px;

    color: var(--app-text-secondary);

    font-size: 0.9rem;
    font-weight: 400;

    line-height: 1.5;

    p {
      margin: 0;

      & + p {
        margin-top: 12px;
      }
    }
  }

  .dialog-actions {
    width: 100%;

    display: flex;
    align-items: center;
    justify-content: flex-end;

    gap: 12px;

    padding: 0 20px 20px 20px;

    .dialog-btn {
      min-width: 104px;
      min-height: var(--dialog-action-height, 44px);

      display: flex;
      align-items: center;
      justify-content: center;

      padding: 0 16px;

      border-radius: var(--radius-control, 8px);

      font-size: 0.85rem;
      font-weight: 500;

      cursor: pointer;

      transition: all 0.2s ease-out;

      &.cancel-btn {
        color: var(--app-text-secondary);

        background-color: var(--app-surface);

        border: 1px solid var(--app-border-strong);

        &:hover {
          background-color: var(--app-surface-muted);
        }
      }

      &.confirm-btn {
        color: var(--button-primary-text);

        background-color: var(--button-primary);

        border: 1px solid var(--app-border);

        &:hover:not(:disabled) {
          opacity: 0.9;
        }
      }

      &:disabled {
        opacity: 0.45;

        cursor: default;
        pointer-events: none;
      }
    }
  }
}
</style>
