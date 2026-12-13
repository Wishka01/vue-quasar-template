<template>
  <q-dialog ref="dialogRef" :persistent="props.persistent" @hide="onDialogHide">
    <div class="basic-dialog-container" :style="buildDialogStyles()">
      <div v-if="props.title || $slots.header" class="dialog-header" :style="buildHeaderStyles()">
        <slot name="header">
          <span class="dialog-title">
            {{ props.title }}
          </span>
        </slot>

        <button v-if="props.showClose" type="button" class="close-btn" @click="onClose">
          <div class="svg-container" v-html="CLOSE" />
        </button>
      </div>

      <div class="dialog-content" :style="buildContentStyles()">
        <slot />
      </div>

      <div v-if="$slots.actions" class="dialog-actions" :style="buildActionsStyles()">
        <slot name="actions" />
      </div>
    </div>
  </q-dialog>
</template>

<script setup lang="ts">
import { CLOSE } from './table-icons';
import { useDialogPluginComponent } from 'quasar';

export interface DialogContainerStyles {
  width?: string;
  minWidth?: string;
  maxWidth?: string;

  height?: string;
  minHeight?: string;
  maxHeight?: string;

  borderRadius?: string;
  padding?: string;
}

export interface DialogContainerHeaderStyles {
  fontSize?: string;
  fontWeight?: string;

  padding?: string;
}

export interface DialogContainerContentStyles {
  fontSize?: string;
  lineHeight?: string;

  padding?: string;
}

export interface DialogContainerActionsStyles {
  gap?: string;
  padding?: string;
}

export interface BasicDialogContainerStyles {
  dialog?: DialogContainerStyles;
  header?: DialogContainerHeaderStyles;
  content?: DialogContainerContentStyles;
  actions?: DialogContainerActionsStyles;
}

export interface BasicDialogContainerProps {
  title?: string;

  /**
   * Cuando es true, el diálogo solamente puede cerrarse
   * mediante una acción explícita.
   */
  persistent?: boolean;

  /**
   * Determina si se muestra el botón de cierre.
   */
  showClose?: boolean;

  styles?: BasicDialogContainerStyles;
}

const STYLES_FIELD_MAP: Record<string, string> = {
  width: 'width',
  minWidth: 'min-width',
  maxWidth: 'max-width',

  height: 'height',
  minHeight: 'min-height',
  maxHeight: 'max-height',

  fontSize: 'font-size',
  fontWeight: 'font-weight',
  lineHeight: 'line-height',

  borderRadius: 'border-radius',

  padding: 'padding',
  gap: 'gap',
};

const props = withDefaults(defineProps<BasicDialogContainerProps>(), {
  title: '',
  persistent: false,
  showClose: true,
});

defineEmits([...useDialogPluginComponent.emits]);

const { dialogRef, onDialogHide, onDialogCancel } = useDialogPluginComponent();

/**
 * Solicita el cierre del diálogo al consumidor.
 */
function onClose() {
  onDialogCancel();
}

/**
 * Construye los estilos del contenedor.
 * @return Declaraciones CSS de la superficie.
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
 * Construye los estilos del espacio de contenido.
 * @return Declaraciones CSS del cuerpo.
 */
function buildContentStyles(): string {
  return generateStyles(props.styles?.content);
}

/**
 * Construye los estilos del pie de acciones.
 * @return Declaraciones CSS del pie.
 */
function buildActionsStyles(): string {
  return generateStyles(props.styles?.actions);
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

    generatedStyles.push(`${styleName}: ${String(value)};`);
  });

  return generatedStyles.join(' ');
}
</script>

<style scoped lang="scss">
.basic-dialog-container {
  width: 600px;
  max-width: calc(100vw - 32px);
  max-height: calc(100vh - 32px);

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

    display: flex;
    align-items: center;
    justify-content: space-between;

    gap: 16px;

    padding: 20px;

    border-bottom: 1px solid var(--app-border);

    .dialog-title {
      color: var(--app-text);

      font-size: 1rem;
      font-weight: 600;
    }

    .close-btn {
      width: 32px;
      height: 32px;

      display: flex;
      align-items: center;
      justify-content: center;

      flex-shrink: 0;

      padding: 0;

      color: var(--app-text-secondary);

      font-size: 1.4rem;
      line-height: 1;

      background-color: transparent;

      border: none;
      border-radius: var(--radius-control, 8px);

      cursor: pointer;

      transition: all 0.2s ease-out;

      &:hover {
        color: var(--app-text);

        background-color: var(--app-surface-muted);
      }
    }
  }

  .dialog-content {
    width: 100%;

    flex: 1;

    padding: 20px;

    color: var(--app-text);

    overflow: auto;
  }

  .dialog-actions {
    width: 100%;

    display: flex;
    align-items: center;
    justify-content: flex-end;

    gap: 12px;

    padding: 0 20px 20px 20px;
  }
}
</style>
