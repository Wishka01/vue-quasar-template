<template>
  <div ref="selectContainer" class="basic-select-container" :class="buildContainerClasses()">
    <div
      :id="props.id ?? controlId"
      ref="control"
      class="select-control"
      :style="buildControlStyles()"
      role="combobox"
      :aria-expanded="isOpen"
      :aria-label="props.ariaLabel"
      :aria-labelledby="props.ariaLabelledby"
      aria-haspopup="listbox"
      :aria-controls="isOpen ? listboxId : undefined"
      :aria-activedescendant="
        isOpen && activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined
      "
      :aria-disabled="props.disabled"
      :tabindex="props.disabled ? -1 : 0"
      @click.prevent="toggleDropdown"
      @keydown.enter.prevent="confirmActiveOption"
      @keydown.space.prevent="confirmActiveOption"
      @keydown.esc.stop.prevent="closeDropdown"
      @keydown.tab="closeDropdown"
      @keydown.down.prevent="moveActiveOption(1)"
      @keydown.up.prevent="moveActiveOption(-1)"
    >
      <div class="value-container">
        <slot
          v-if="selectedOption"
          name="selected"
          :option="selectedOption"
          :value="selectedOption.value"
        >
          <span class="selected-value">
            {{ selectedOption.label }}
          </span>
        </slot>

        <span v-else class="placeholder">
          {{ props.placeholder }}
        </span>
      </div>

      <div class="actions-container">
        <button
          v-if="props.clearable && selectedOption && !props.disabled"
          type="button"
          class="clear-btn"
          :aria-label="props.clearLabel"
          @click.stop.prevent="clearSelection"
          @keydown.stop
        >
          ×
        </button>

        <div class="arrow" :class="{ opened: isOpen }"></div>
      </div>
    </div>
  </div>

  <!--
    El dropdown se renderiza fuera del contenedor del select.

    Esto evita que un contenedor padre con overflow:auto,
    como BasicDialogContainer, genere scroll al abrir
    las opciones.
  -->
  <Teleport to="body">
    <Transition name="dropdown">
      <div
        v-if="isOpen"
        ref="optionsContainer"
        :id="listboxId"
        role="listbox"
        :aria-label="props.ariaLabel"
        :aria-labelledby="props.ariaLabelledby ?? props.id ?? controlId"
        class="options-container"
        :class="{ 'open-up': dropdownDirection === 'up' }"
        :style="buildOptionsStyles()"
      >
        <div
          v-for="(option, index) in props.options"
          :key="`select_option_${index}`"
          :id="`${listboxId}-${index}`"
          role="option"
          :aria-selected="isSelected(option)"
          :aria-disabled="Boolean(option.disabled)"
          class="option"
          :class="buildOptionClasses(option, index)"
          :style="buildOptionStyles(option)"
          @mouseenter="activeIndex = index"
          @mousedown.prevent
          @click.stop="selectOption(option)"
        >
          <slot name="option" :option="option" :value="option.value" :selected="isSelected(option)">
            {{ option.label }}
          </slot>
        </div>

        <div v-if="props.options.length === 0" class="empty-options">
          {{ props.emptyText }}
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts" generic="T extends string | number | boolean | object">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch, type Ref } from 'vue';

export interface SelectOption<T> {
  label: string;
  value: T;

  disabled?: boolean;

  styles?: SelectOptionStyles;
}

export interface SelectControlStyles {
  height?: string;
  fontSize?: string;
  borderWidth?: string;
  borderRadius?: string;
  padding?: string;
}

export interface SelectOptionsStyles {
  maxHeight?: string;
  fontSize?: string;
  borderWidth?: string;
  borderRadius?: string;
}

export interface SelectOptionStyles {
  height?: string;
  fontSize?: string;
  padding?: string;
}

export interface SelectStyles {
  control?: SelectControlStyles;
  options?: SelectOptionsStyles;
  option?: SelectOptionStyles;
}

export interface SelectProps<T> {
  id?: string;
  ariaLabel?: string;
  ariaLabelledby?: string;
  clearLabel?: string;
  modelValue?: T | null;

  options: SelectOption<T>[];

  placeholder?: string;
  emptyText?: string;

  disabled?: boolean;
  clearable?: boolean;

  styles?: SelectStyles;

  /**
   * Permite definir cómo comparar valores.
   *
   * Es especialmente útil cuando T es un objeto.
   */
  compareValues?: (a: T, b: T) => boolean;
}

const STYLES_FIELD_MAP: Record<string, string> = {
  height: 'height',
  maxHeight: 'max-height',
  fontSize: 'font-size',
  borderWidth: 'border-width',
  borderRadius: 'border-radius',
  padding: 'padding',
};

const DROPDOWN_GAP = 6;
const VIEWPORT_MARGIN = 8;

const props = withDefaults(defineProps<SelectProps<T>>(), {
  modelValue: null,
  placeholder: 'Seleccionar...',
  emptyText: 'No hay opciones disponibles.',
  disabled: false,
  clearable: false,
  clearLabel: 'Limpiar selección',
});

const emit = defineEmits<{
  'update:modelValue': [value: T | null];
  change: [value: T | null, option: SelectOption<T> | null];
}>();

const selectContainer: Ref<HTMLElement | null> = ref(null);
let containingLabel: HTMLLabelElement | null = null;
const control: Ref<HTMLElement | null> = ref(null);
const controlId = useId();
const listboxId = `${controlId}-listbox`;

const optionsContainer: Ref<HTMLElement | null> = ref(null);

const isOpen = ref(false);

const activeIndex = ref(-1);

const dropdownDirection = ref<'up' | 'down'>('down');

/**
 * Altura disponible en píxeles para el dropdown según la dirección
 * determinada dinámicamente.
 *
 * null indica que todavía no fue calculada.
 */
const dropdownAvailableHeight: Ref<number | null> = ref(null);

/**
 * Coordenadas del dropdown relativas al viewport.
 *
 * Son necesarias porque optionsContainer se renderiza mediante
 * Teleport directamente dentro de body.
 */
const dropdownTop: Ref<number | null> = ref(null);

const dropdownLeft: Ref<number | null> = ref(null);

const dropdownWidth: Ref<number | null> = ref(null);

const selectedOption = computed<SelectOption<T> | null>(() => {
  const modelValue = props.modelValue;

  if (modelValue === null || modelValue === undefined) return null;

  return props.options.find((option) => areValuesEqual(option.value, modelValue)) ?? null;
});

/**
 * Compara valores con la igualdad configurada.
 * @param a Primer valor.
 * @param b Segundo valor.
 * @return Si ambos valores representan la misma selección.
 */
function areValuesEqual(a: T, b: T): boolean {
  if (props.compareValues) return props.compareValues(a, b);

  return Object.is(a, b);
}

/**
 * Comprueba si una opción representa el valor actual.
 * @param option Opción que se compara.
 * @return Si la opción está seleccionada.
 */
function isSelected(option: SelectOption<T>): boolean {
  const modelValue = props.modelValue;

  if (modelValue === null || modelValue === undefined) return false;

  return areValuesEqual(option.value, modelValue);
}

/**
 * Abre o cierra las opciones sin modificar la selección actual.
 */
function toggleDropdown() {
  if (props.disabled) return;

  if (isOpen.value) {
    closeDropdown();
    return;
  }

  void openDropdown();
}

/**
 * Evita que el label nativo active la X como si fuera el campo asociado.
 * @param event Clic sobre la etiqueta o sobre el selector personalizado.
 */
function onContainingLabelClick(event: MouseEvent): void {
  if (props.disabled || !(event.target instanceof Element)) return;
  if (containingLabel?.control && !selectContainer.value?.contains(containingLabel.control)) return;
  const inside = selectContainer.value?.contains(event.target);
  if (!inside && event.target.closest('button,a,input,select,textarea')) return;
  event.preventDefault();
  if (!inside) {
    control.value?.focus({ preventScroll: true });
    void openDropdown();
  }
}

/**
 * Abre el dropdown y, luego de que Vue lo renderice,
 * determina si existe más espacio disponible arriba o abajo.
 */
async function openDropdown() {
  if (props.disabled) return;

  /*
   * Antes de abrir guardamos ancho y posición horizontal.
   *
   * Esto permite que el dropdown tenga desde su primer render
   * el mismo ancho que el select, incluso estando teletransportado.
   */
  if (selectContainer.value) {
    const selectRect = selectContainer.value.getBoundingClientRect();

    dropdownLeft.value = selectRect.left;
    dropdownWidth.value = selectRect.width;
  } else {
    dropdownLeft.value = null;
    dropdownWidth.value = null;
  }

  dropdownDirection.value = 'down';
  dropdownAvailableHeight.value = null;
  dropdownTop.value = null;

  isOpen.value = true;

  const selectedIndex = props.options.findIndex(isSelected);

  activeIndex.value = selectedIndex >= 0 ? selectedIndex : getNextEnabledOption(-1, 1);

  await nextTick();

  calculateDropdownPosition();
  scrollActiveOption();
}

/**
 * Confirma la opción activa o abre la lista cuando está cerrada.
 */
function confirmActiveOption() {
  if (props.disabled) return;
  if (!isOpen.value) {
    void openDropdown();
    return;
  }
  const option = props.options[activeIndex.value];
  if (option) selectOption(option);
}

/**
 * Mantiene la opción activa dentro de la zona visible del desplegable.
 */
function scrollActiveOption() {
  const container = optionsContainer.value;
  const option = container?.children[activeIndex.value] as HTMLElement | undefined;
  if (!container || !option) return;
  const top = option.offsetTop;
  const bottom = top + option.offsetHeight;
  if (top < container.scrollTop) container.scrollTop = top;
  else if (bottom > container.scrollTop + container.clientHeight) {
    container.scrollTop = bottom - container.clientHeight;
  }
}

watch(activeIndex, () => void nextTick(scrollActiveOption));
watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) closeDropdown();
  },
);

/**
 * Cierra el listado y restablece su navegación temporal.
 */
function closeDropdown() {
  isOpen.value = false;
  activeIndex.value = -1;

  dropdownDirection.value = 'down';
  dropdownAvailableHeight.value = null;

  dropdownTop.value = null;
  dropdownLeft.value = null;
  dropdownWidth.value = null;
}

/**
 * Determina la dirección óptima para desplegar las opciones.
 *
 * Prioridad:
 *
 * 1) Abajo, si el dropdown entra completo.
 * 2) Arriba, si abajo no entra pero arriba sí.
 * 3) Si no entra completo en ninguna dirección,
 *    utiliza el lado con mayor espacio disponible.
 *
 * El dropdown utiliza position: fixed porque se encuentra
 * teletransportado a body.
 */
function calculateDropdownPosition() {
  if (!selectContainer.value || !optionsContainer.value) return;

  const selectRect = selectContainer.value.getBoundingClientRect();

  const dropdownRect = optionsContainer.value.getBoundingClientRect();

  const dropdownHeight = dropdownRect.height;

  const spaceBelow = Math.max(
    window.innerHeight - selectRect.bottom - DROPDOWN_GAP - VIEWPORT_MARGIN,
    0,
  );

  const spaceAbove = Math.max(selectRect.top - DROPDOWN_GAP - VIEWPORT_MARGIN, 0);

  const fitsBelow = dropdownHeight <= spaceBelow;
  const fitsAbove = dropdownHeight <= spaceAbove;

  if (fitsBelow) {
    dropdownDirection.value = 'down';
  } else if (fitsAbove) {
    dropdownDirection.value = 'up';
  } else {
    dropdownDirection.value = spaceAbove > spaceBelow ? 'up' : 'down';
  }

  const availableHeight = dropdownDirection.value === 'up' ? spaceAbove : spaceBelow;

  dropdownAvailableHeight.value = availableHeight;

  /*
   * Las coordenadas son relativas al viewport porque
   * optionsContainer utiliza position: fixed.
   */
  dropdownLeft.value = selectRect.left;
  dropdownWidth.value = selectRect.width;

  if (dropdownDirection.value === 'down') {
    dropdownTop.value = selectRect.bottom + DROPDOWN_GAP;
  } else {
    /*
     * Si el dropdown no entra completamente, su altura será
     * limitada por dropdownAvailableHeight.
     */
    const renderedHeight = Math.min(dropdownHeight, availableHeight);

    dropdownTop.value = selectRect.top - DROPDOWN_GAP - renderedHeight;
  }
}

/**
 * Selecciona una opción habilitada y conserva el foco en el control.
 * @param option Opción que se desea confirmar.
 */
function selectOption(option: SelectOption<T>) {
  if (props.disabled || option.disabled) return;

  emit('update:modelValue', option.value);
  emit('change', option.value, option);

  closeDropdown();
  control.value?.focus({ preventScroll: true });
}

/**
 * Limpia la selección y devuelve el foco al control habilitado.
 */
function clearSelection() {
  if (props.disabled) return;
  emit('update:modelValue', null);
  emit('change', null, null);

  closeDropdown();
  control.value?.focus({ preventScroll: true });
}

/**
 * Abre la lista o avanza entre sus opciones habilitadas.
 * @param direction Sentido del recorrido por teclado.
 */
function moveActiveOption(direction: 1 | -1) {
  if (props.disabled) return;
  if (!isOpen.value) {
    void openDropdown();
    return;
  }

  const nextIndex = getNextEnabledOption(activeIndex.value, direction);

  if (nextIndex >= 0) activeIndex.value = nextIndex;
}

/**
 * Busca la próxima opción habilitada.
 * @param currentIndex Índice desde el que se inicia la búsqueda.
 * @param direction Sentido del recorrido.
 * @return Índice de la opción habilitada, o -1 si no existe.
 */
function getNextEnabledOption(currentIndex: number, direction: 1 | -1): number {
  if (props.options.length === 0) return -1;

  let index = currentIndex;

  for (let i = 0; i < props.options.length; i++) {
    index += direction;

    if (index >= props.options.length) index = 0;

    if (index < 0) index = props.options.length - 1;

    if (!props.options[index]?.disabled) return index;
  }

  return -1;
}

/**
 * Construye las clases del contenedor según su estado.
 * @return Clases activas del contenedor.
 */
function buildContainerClasses(): string {
  const classes: string[] = [];

  if (props.disabled) classes.push('disabled');

  if (isOpen.value) classes.push('opened');

  return classes.join(' ');
}

/**
 * Construye las clases de una opción.
 * @param option Opción que se presenta.
 * @param index Índice en el listado.
 * @return Clases activas de la opción.
 */
function buildOptionClasses(option: SelectOption<T>, index: number): string {
  const classes: string[] = [];

  if (option.disabled) classes.push('disabled');

  if (isSelected(option)) classes.push('selected');

  if (activeIndex.value === index) classes.push('active');

  return classes.join(' ');
}

/**
 * Construye los estilos personalizados del control.
 * @return Declaraciones CSS del control.
 */
function buildControlStyles(): string {
  return generateStyles(props.styles?.control);
}

/**
 * Construye los estilos del contenedor de opciones.
 *
 * La altura configurada mediante props.styles.options.maxHeight
 * sigue siendo respetada, pero nunca puede superar el espacio
 * realmente disponible en el viewport.
 *
 * Como el dropdown se encuentra teletransportado a body,
 * también se agregan sus coordenadas y ancho.
 * @return Declaraciones CSS del listado de opciones.
 */
function buildOptionsStyles(): string {
  const styles = generateStyles(props.styles?.options);

  const configuredMaxHeight = props.styles?.options?.maxHeight ?? '240px';

  /*
   * Durante el primer render necesitamos que el elemento exista
   * para poder medir su altura.
   *
   * Se coloca fuera del viewport y oculto para evitar que
   * aparezca durante un frame en una posición incorrecta.
   *
   * El ancho sí se aplica para que la medición vertical sea
   * equivalente a la que tendrá finalmente.
   */
  if (dropdownTop.value === null || dropdownLeft.value === null || dropdownWidth.value === null) {
    const widthStyle = dropdownWidth.value !== null ? `width: ${dropdownWidth.value}px;` : '';

    return `
      ${styles}
      position: fixed;
      top: -9999px;
      left: -9999px;
      ${widthStyle}
      max-height: ${configuredMaxHeight};
      visibility: hidden;
    `.trim();
  }

  const availableHeight = dropdownAvailableHeight.value ?? window.innerHeight;

  const dynamicMaxHeight = `max-height: min(${configuredMaxHeight}, ${availableHeight}px);`;

  return `
    ${styles}

    position: fixed;

    top: ${dropdownTop.value}px;
    left: ${dropdownLeft.value}px;

    width: ${dropdownWidth.value}px;

    ${dynamicMaxHeight}

    visibility: visible;
  `.trim();
}

/**
 * Construye los estilos de una opción de manera dinámica
 * y en orden de prioridad:
 *
 * 1) option.styles.
 * 2) props.styles.option.
 * @param option Opción cuyos estilos se resuelven.
 * @return Declaraciones CSS de la opción.
 */
function buildOptionStyles(option: SelectOption<T>): string {
  const stylesMap: Record<string, string> = {};

  const globalStyles = props.styles?.option;
  const optionStyles = option.styles;

  if (globalStyles) {
    Object.keys(globalStyles).forEach((style) => {
      const value = globalStyles[style as keyof SelectOptionStyles];

      if (!value) return;

      stylesMap[style] = value;
    });
  }

  if (optionStyles) {
    Object.keys(optionStyles).forEach((style) => {
      const value = optionStyles[style as keyof SelectOptionStyles];

      if (!value) return;

      stylesMap[style] = value;
    });
  }

  return generateStyles(stylesMap);
}

/**
 * Convierte los estilos admitidos en declaraciones CSS.
 * @param styles Propiedades visuales declaradas.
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

/**
 * Cierra el dropdown cuando se hace click fuera del control
 * y fuera del contenedor de opciones.
 *
 * Es necesario verificar ambos porque optionsContainer
 * ya no es hijo de selectContainer debido al Teleport.
 * @param event Clic recibido por el documento.
 */
function onDocumentClick(event: MouseEvent) {
  const target = event.target as Node;

  const clickedControl = selectContainer.value?.contains(target) ?? false;

  const clickedDropdown = optionsContainer.value?.contains(target) ?? false;

  if (!clickedControl && !clickedDropdown) closeDropdown();
}

/**
 * Si cambia el viewport o algún contenedor con scroll,
 * recalculamos la posición del dropdown mientras permanezca abierto.
 */
function onViewportChange() {
  if (!isOpen.value) return;

  calculateDropdownPosition();
}

onMounted(() => {
  containingLabel = selectContainer.value?.closest('label') ?? null;
  containingLabel?.addEventListener('click', onContainingLabelClick, true);
  document.addEventListener('mousedown', onDocumentClick);

  window.addEventListener('resize', onViewportChange);

  /*
   * capture = true permite detectar también el scroll
   * de contenedores internos, no solamente window.
   */
  window.addEventListener('scroll', onViewportChange, true);
});

onBeforeUnmount(() => {
  containingLabel?.removeEventListener('click', onContainingLabelClick, true);
  document.removeEventListener('mousedown', onDocumentClick);

  window.removeEventListener('resize', onViewportChange);

  window.removeEventListener('scroll', onViewportChange, true);
});
</script>

<style scoped lang="scss">
.basic-select-container {
  width: 100%;
  position: relative;

  .select-control {
    width: 100%;
    height: 40px;

    display: flex;
    align-items: center;
    justify-content: space-between;

    gap: 12px;

    padding: 0 12px;

    background-color: var(--app-surface);

    border: 1px solid var(--app-border-strong);
    border-radius: var(--radius-control, 8px);

    color: var(--app-text-secondary);
    font-size: 0.9rem;
    font-weight: 400;

    cursor: pointer;

    transition: all 0.2s ease-out;

    .value-container {
      min-width: 0;
      flex: 1;

      .selected-value,
      .placeholder {
        display: block;

        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .placeholder {
        opacity: 0.55;
      }
    }

    .actions-container {
      flex-shrink: 0;

      display: flex;
      align-items: center;

      gap: 10px;

      .clear-btn {
        width: 20px;
        height: 20px;

        padding: 0;

        display: flex;
        align-items: center;
        justify-content: center;

        border: none;
        background: transparent;

        color: var(--app-text-secondary);

        font-size: 18px;
        line-height: 1;

        cursor: pointer;

        opacity: 0.65;

        transition: opacity 0.2s ease;

        &:hover {
          opacity: 1;
        }
      }

      .arrow {
        width: 8px;
        height: 8px;

        border-right: 2px solid var(--app-text-secondary);
        border-bottom: 2px solid var(--app-text-secondary);

        transform: rotate(45deg) translateY(-2px);

        transition: transform 0.2s ease-out;

        &.opened {
          transform: rotate(225deg) translate(-2px, -2px);
        }
      }
    }

    &:hover {
      background-color: var(--app-surface-muted);
    }

    &:focus {
      border-color: var(--button-primary);
    }

    &:focus-visible {
      outline: 2px solid var(--app-focus-ring);
      outline-offset: 2px;
    }
  }

  &.opened {
    .select-control {
      border-color: var(--button-primary);
    }
  }

  &.disabled {
    opacity: 0.55;

    .select-control {
      cursor: default;

      &:hover {
        background-color: var(--app-surface);
      }
    }
  }
}

/*
 * El dropdown está fuera de .basic-select-container porque
 * Teleport lo renderiza directamente dentro de body.
 */
.options-container {
  max-height: 240px;

  box-sizing: border-box;

  position: fixed;

  /*
   * Debe estar por encima del dialog/backdrop.
   */
  z-index: 7000;

  overflow-y: auto;

  padding: 4px;

  background-color: var(--app-surface);

  border: 1px solid var(--app-border-strong);
  border-radius: var(--radius-control, 8px);

  box-shadow:
    0 4px 8px rgba(0, 0, 0, 0.08),
    0 8px 24px rgba(0, 0, 0, 0.08);

  transform-origin: top center;

  &.open-up {
    transform-origin: bottom center;
  }

  .option {
    width: 100%;
    min-height: 40px;

    display: flex;
    align-items: center;

    padding: 8px 12px;

    color: var(--app-text-secondary);

    font-size: 0.9rem;
    font-weight: 400;

    border-radius: 0;

    &:first-child {
      border-radius: 6px 6px 0 0;
    }

    &:last-child {
      border-radius: 0 0 6px 6px;
    }

    cursor: pointer;

    transition: all 0.15s ease-out;

    &:hover,
    &.active {
      background-color: var(--app-surface-muted);
    }

    &.selected {
      color: var(--app-text);
      font-weight: 600;

      background-color: var(--app-surface-muted);
    }

    &.disabled {
      opacity: 0.4;
      cursor: default;
      pointer-events: none;
    }
  }

  .empty-options {
    min-height: 40px;

    display: flex;
    align-items: center;

    padding: 8px 12px;

    color: var(--app-text-secondary);

    font-size: 0.85rem;

    opacity: 0.55;
  }
}

.dropdown-enter-active,
.dropdown-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: scaleY(0.96);
}
</style>
