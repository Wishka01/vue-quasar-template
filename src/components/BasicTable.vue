<template>
  <div
    class="basic-table-container"
    :class="{ 'basic-table-container--contained': contained }"
    :aria-busy="loading"
  >
    <div v-if="loadError" role="alert" class="table-message">
      {{ t('operation.loadFailed') }} {{ localRows.length ? t('operation.previousData') : '' }}
      <button type="button" @click="reload(true)">{{ t('app.retry') }}</button>
    </div>
    <div
      v-if="$slots.mobile && !showTableState"
      ref="mobileRowsRegion"
      class="mobile-rows"
      role="region"
      :aria-label="t('listTools.tableRegion')"
      tabindex="0"
    >
      <div v-for="(row, index) in localRows" :key="index"><slot name="mobile" :row="row" /></div>
    </div>
    <div
      ref="tableRegion"
      class="table-wrapper"
      role="region"
      tabindex="0"
      :aria-label="t('listTools.tableRegion')"
      :class="{
        'no-pagination': !localPagination,
        'has-mobile': Boolean($slots.mobile),
        'showing-state': showTableState,
      }"
      :style="buildTableWrapperStyles()"
    >
      <table class="table" :class="{ 'table-with-state': showTableState }">
        <thead>
          <tr>
            <th
              :class="buildHeaderClasses(column)"
              :style="buildThStyles(column)"
              v-for="(column, index) in props.columns"
              :key="`table_header_${column.label}_${index}`"
            >
              {{ column.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="showTableState" class="table-state-row">
            <td :colspan="Math.max(1, props.columns.length)" class="table-state-cell">
              <div role="status" class="table-state">
                <q-spinner v-if="loading" size="32px" aria-hidden="true" />
                <q-icon v-else name="search_off" size="36px" aria-hidden="true" />
                <span>{{ tableStateLabel }}</span>
              </div>
            </td>
          </tr>
          <template v-else>
            <tr
              :class="buildRowClasses()"
              :tabindex="props.onRowClick ? 0 : undefined"
              @keydown.enter.self.prevent="onRowclick($event, row)"
              v-for="(row, rowIndex) in localRows"
              :key="`table_row_${rowIndex}`"
              @click="onRowclick($event, row)"
            >
              <td
                :class="buildColumnClasses(column)"
                :style="buildTdStyles(column)"
                v-for="(column, colIndex) in props.columns"
                :key="`table_cell_${column.label}_${colIndex}`"
                @click="onCellClick($event, column, row)"
              >
                <slot
                  :name="`cell-${column.field}`"
                  :row="row"
                  :column="column"
                  :value="getFieldValue(row, column.field)"
                >
                  {{
                    column.formatValue
                      ? column.formatValue(row.value)
                      : getFieldValue(row, column.field)
                  }}
                </slot>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
    <div v-if="localPagination" class="pagination-container">
      <div class="left-container">
        <div class="pagination-config-container">
          <span class="showing">{{ t('operation.pageSize') }}</span>
          <div class="select-container">
            <BasicSelect
              :options="paginationOptions"
              :model-value="selectedPaginationLimit"
              :aria-label="t('operation.pageSize')"
              :disabled="loading"
              @update:model-value="onChangePaginationLimit"
            />
          </div>
          <span class="pagination-info">{{ t('operation.resultCount', totalCount) }}</span>
        </div>
      </div>
      <div class="right-container">
        <button
          :disabled="localPagination?.offset === 0"
          class="pagination-btn start-end-btn"
          :aria-label="t('app.firstPagination')"
          @click="onChangePagination(0)"
        >
          <div class="svg-container" v-html="ALL_LEFT" />
          <q-tooltip>{{ t('app.firstPagination') }}</q-tooltip>
        </button>
        <button
          :disabled="localPagination?.offset === 0"
          class="pagination-btn"
          @click="onPreviousPaginationBtn"
          :aria-label="t('app.previousPagination')"
        >
          <div class="svg-container" v-html="LEFT" />
          <q-tooltip>{{ t('app.previousPagination') }}</q-tooltip>
        </button>
        <button
          class="pagination-btn index-btn"
          :aria-label="`${t('operation.page')} ${controller.label}`"
          :aria-current="controller.value === actualPage ? 'page' : undefined"
          :class="controller.value === actualPage ? 'selected' : ''"
          v-for="(controller, index) in paginationControllers"
          :key="`pagination_controller_${index}`"
          @click="onChangePagination(controller.value)"
        >
          {{ controller.label }}
        </button>
        <button
          :disabled="localPagination.offset + localPagination.limit! >= totalCount"
          class="pagination-btn"
          @click="onNextPaginationBtn"
          :aria-label="t('app.nextPagination')"
        >
          <div class="svg-container" v-html="RIGHT" />
          <q-tooltip>{{ t('app.nextPagination') }}</q-tooltip>
        </button>
        <button
          :disabled="localPagination.offset + localPagination.limit! >= totalCount"
          class="pagination-btn start-end-btn"
          :aria-label="t('app.lastPagination')"
          @click="
            onChangePagination(Math.max(0, Math.ceil(totalCount / localPagination.limit!) - 1))
          "
        >
          <div class="svg-container" v-html="ALL_RIGHT" />
          <q-tooltip>{{ t('app.lastPagination') }}</q-tooltip>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" generic="T">
import {
  DEFAULT_GRID_PAGE_SIZE,
  GRID_PAGE_SIZES,
  type PaginatedData,
  type Pagination,
} from './table-pagination';
import { ALL_LEFT, ALL_RIGHT, LEFT, RIGHT } from './table-icons';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import BasicSelect, { type SelectOption } from './BasicSelect.vue';

export type HTMLTableValue = string;

export interface TableColumn<T> {
  label: string;
  field: string;
  align?: 'LEFT' | 'RIGHT' | 'CENTER';

  min_width?: boolean;

  thStyles?: TableThStyles;
  tdStyles?: TableTdStyles;

  onCellClick?: (value: T) => void;
  formatValue?: ((value: T) => string) | ((value: T) => HTMLTableValue);
}

export interface TableRow<T> {
  value: T;
}

export interface TablePagination<T> extends Pagination {
  fetchFunction: (pagination: Pagination) => Promise<PaginatedData<T>>;
}

export interface TableThStyles {
  height?: string;
  fontSize?: string;
  borderWidth?: string;
  padding?: string;
  align?: string;
  background?: string;
  borderRadius?: string;
}

// Cambiar a una interface que extienda TableThStyles cuando incorpore campos adicionales.
export type TableHeaderStyles = TableThStyles;

export interface TableTdStyles {
  height?: string;
  fontSize?: string;
  borderWidth?: string;
  padding?: string;
  background?: string;
  borderRadius?: string;
}

// Cambiar a una interface que extienda TableTdStyles cuando incorpore campos adicionales.
export type TableBodyStyles = TableTdStyles;

export interface TableStyles {
  header?: TableHeaderStyles;
  body?: TableBodyStyles;
}

export interface TableProps<T> {
  contained?: boolean;
  clientPagination?: boolean;
  pending?: boolean;
  failed?: boolean;
  onRetry?: () => void | Promise<void>;
  onPageChange?: (pagination: Pagination) => void | Promise<void>;
  onDataLoaded?: (pagination: Pagination) => void | Promise<void>;
  columns: TableColumn<T>[];
  rows: TableRow<T>[];

  /**
   * Etiqueta de carga; si se omite, utiliza la traducción general de la tabla.
   */
  loadingLabel?: string;
  /**
   * Etiqueta sin resultados; si se omite, utiliza la traducción general de la tabla.
   */
  noDataLabel?: string;

  pagination?: TablePagination<T>;

  onRowClick?: ((value: T) => void | Promise<void>) | undefined;

  sorteableColumns?: boolean;

  styles?: TableStyles;
}

export interface BasicTableExpose {
  fetchData(): Promise<void>;
}

// Map para determinar el estilo a aplicar en base al atributo recibido desde la interfaz.
const STYLES_FIELD_MAP: Record<string, string> = {
  height: 'height',
  fontSize: 'font-size',
  borderWidth: 'border-width',
  borderRadius: 'border-radius',
  padding: 'padding',
  align: 'text-align',
  background: 'background',
};

const { t } = useI18n();
const props = defineProps<TableProps<T>>();

const localRows: Ref<TableRow<T>[]> = ref([]);
const localPagination: Ref<Pagination | null> = ref(
  props.clientPagination ? { offset: 0, limit: DEFAULT_GRID_PAGE_SIZE } : null,
);
const tableRegion = ref<HTMLElement | null>(null);
const mobileRowsRegion = ref<HTMLElement | null>(null);

const totalCount: Ref<number> = ref(0);
const actualPage: Ref<number> = ref(0);

const selectedPaginationLimit: Ref<number> = ref(DEFAULT_GRID_PAGE_SIZE);

const paginationOptions: SelectOption<number>[] = GRID_PAGE_SIZES.map((value) => ({
  label: String(value),
  value,
}));

const fetchLoading = ref(false);
const fetchError = ref(false);
const loading = computed(() => fetchLoading.value || props.pending);
const loadError = computed(() => fetchError.value || props.failed);
let requestGeneration = 0;

/**
 * Indica cuándo el cuerpo presenta un estado en lugar de filas.
 * @return Si la tabla está cargando o terminó sin resultados y sin error.
 */
const showTableState = computed(
  () => loading.value || (!loadError.value && !localRows.value.length),
);

/**
 * Resuelve la etiqueta del estado con traducciones reactivas cuando no se personaliza.
 * @return Etiqueta de carga o de ausencia de resultados.
 */
const tableStateLabel = computed(() =>
  loading.value
    ? (props.loadingLabel ?? t('app.tableLoadingLabel'))
    : (props.noDataLabel ?? t('app.noTableDataDefaultLabel')),
);

const paginationControllers = computed(() => {
  if (!localPagination.value) return [];
  const pages = Math.ceil(totalCount.value / localPagination.value.limit!);
  const start = Math.max(0, Math.min(actualPage.value - 1, pages - 3));
  return Array.from({ length: Math.min(3, pages) }, (_, index) => ({
    label: start + index + 1,
    value: start + index,
  }));
});

/**
 * Actualiza las filas cuando un consumidor controla la consulta y el filtrado.
 * @param rows Filas actualmente provistas por el consumidor.
 */
function updateControlledRows(rows: TableRow<T>[]) {
  if (props.pagination) return;
  totalCount.value = rows.length;
  const page = localPagination.value;
  if (!page?.limit) {
    localRows.value = rows;
    return;
  }
  const lastPage = Math.max(0, Math.ceil(rows.length / page.limit) - 1);
  actualPage.value = Math.min(Math.floor(page.offset / page.limit), lastPage);
  page.offset = actualPage.value * page.limit;
  localRows.value = rows.slice(page.offset, page.offset + page.limit);
}

watch(() => props.rows, updateControlledRows, { immediate: true });

onMounted(async () => {
  if (props.pagination) {
    localRows.value = props.rows;
    totalCount.value = props.rows.length;
    localPagination.value = { offset: props.pagination.offset, limit: props.pagination.limit };
    selectedPaginationLimit.value = props.pagination.limit!;
    actualPage.value = Math.floor(props.pagination.offset / props.pagination.limit!);
    await reload();
  }
});

/**
 * Recupera la página solicitada sin sustituir datos por errores ni respuestas antiguas.
 */
async function fetchData(): Promise<void> {
  if (!localPagination.value) return;
  if (!props.pagination) {
    updateControlledRows(props.rows);
    return;
  }
  const generation = ++requestGeneration;
  const requested = { offset: localPagination.value.offset, limit: localPagination.value.limit };
  fetchLoading.value = true;
  fetchError.value = false;
  try {
    const result = await props.pagination.fetchFunction(requested);
    if (generation !== requestGeneration) return;
    if (requested.offset > 0 && requested.offset >= result.total) {
      localPagination.value.offset =
        result.total === 0
          ? 0
          : Math.floor((result.total - 1) / requested.limit!) * requested.limit!;
      await fetchData();
      return;
    }
    localRows.value = result.items.map((item) => ({ value: item }));
    totalCount.value = result.total;
    actualPage.value = Math.floor(requested.offset / requested.limit!);
    selectedPaginationLimit.value = requested.limit!;
    await nextTick();
    if (generation === requestGeneration) await props.onDataLoaded?.(requested);
  } catch (error) {
    if (generation === requestGeneration) {
      fetchError.value = true;
      throw error;
    }
  } finally {
    if (generation === requestGeneration) fetchLoading.value = false;
  }
}

onBeforeUnmount(() => {
  ++requestGeneration;
});

/**
 * Presenta el fallo recuperable al iniciar o paginar sin rechazos de eventos sin manejar.
 * @param fromError Indica si el operador solicitó reintentar una carga fallida.
 */
async function reload(fromError = false): Promise<void> {
  if (fromError && props.onRetry) {
    await props.onRetry();
    return;
  }
  try {
    await fetchData();
  } catch {
    /* El estado visible conserva la falla y permite reintento. */
  }
}

/**
 * Solicita la página anterior dentro de los límites disponibles.
 */
async function onPreviousPaginationBtn() {
  if (!localPagination.value) return;
  if (localPagination.value.offset === 0) return;

  await onChangePagination(actualPage.value - 1);
}

/**
 * Solicita la página siguiente dentro de los límites disponibles.
 */
async function onNextPaginationBtn() {
  if (!localPagination.value) return;
  if (localPagination.value.offset + localPagination.value.limit! >= totalCount.value) return;

  await onChangePagination(actualPage.value + 1);
}

/**
 * Conserva la página solicitada antes de cargar sus datos.
 * @param value Índice de página desde cero.
 */
async function onChangePagination(value: number) {
  if (!localPagination.value) return;

  localPagination.value.offset = localPagination.value.limit! * value;
  ++requestGeneration;
  await props.onPageChange?.({
    offset: localPagination.value.offset,
    limit: localPagination.value.limit,
  });
  await reload();
  resetScrollPosition();
}

/**
 * Reinicia correctamente el índice al cambiar el tamaño de página.
 * @param limit Cantidad confirmada o cancelación del selector.
 */
async function onChangePaginationLimit(limit: number | null) {
  if (!limit || !localPagination.value) return;
  selectedPaginationLimit.value = limit;
  localPagination.value.limit = limit;
  localPagination.value.offset = 0;
  actualPage.value = 0;
  ++requestGeneration;
  await props.onPageChange?.({ offset: 0, limit });
  await reload();
  resetScrollPosition();
}

/**
 * Vuelve al comienzo del listado al paginar sin desplazar el módulo.
 */
function resetScrollPosition() {
  tableRegion.value?.scrollTo({ top: 0 });
  mobileRowsRegion.value?.scrollTo({ top: 0 });
}

/**
 * Recupera el valor de una celda.
 * @param row Fila de la tabla.
 * @param field Campo configurado en la columna.
 * @return Valor del campo de la fila.
 */
function getFieldValue(row: TableRow<T>, field: string): unknown {
  return (row.value as Record<string, unknown>)[field];
}

/**
 * Activa la fila por clic o Enter cuando su página proporciona navegación.
 * @param event Interacción recibida.
 * @param row Registro de la fila.
 */
function onRowclick(event: MouseEvent | KeyboardEvent, row: TableRow<T>) {
  if (props.onRowClick) {
    event.stopPropagation();
    void props.onRowClick(row.value);
  }
}

/**
 * Ejecuta la acción de la celda e impide ejecutar también la acción de fila.
 * @param event Clic recibido.
 * @param column Configuración de la columna.
 * @param row Fila que contiene la celda.
 */
function onCellClick(event: MouseEvent, column: TableColumn<T>, row: TableRow<T>) {
  if (column.onCellClick) {
    event.stopPropagation();
    column.onCellClick(row.value);
  }
}

/**
 * Funcion encarga de construir las clases a ser aplicadas en una fila (tr).
 * @return Clases de interacción de la fila.
 */
function buildRowClasses(): string {
  const classes: string[] = [];

  if (props.onRowClick) classes.push('clickable');

  return classes.join(' ');
}

/**
 * Construye las clases de una celda de la tabla.
 * @param column Columna actual.
 * @return Clases de presentación de la celda.
 */
function buildColumnClasses(column: TableColumn<T>): string {
  const classes: string[] = [];

  switch (column.align) {
    case 'CENTER':
      classes.push('align-center');
      break;
    case 'RIGHT':
      classes.push('align-right');
      break;
    case 'LEFT':
    default:
      classes.push('align-left');
      break;
  }

  if (column.min_width === true) classes.push(`min-width`);

  return classes.join(' ');
}

/**
 * Construye las clases de un encabezado de columna.
 * @param column Definición de la columna.
 * @return Clases aplicables al encabezado.
 */
function buildHeaderClasses(column: TableColumn<T>): string {
  const classes: string[] = [];

  if (props.sorteableColumns === true) classes.push(`sorteable`);

  if (column.min_width === true) classes.push(`min-width`);

  return classes.join(' ');
}

/**
 * Construye los estilos de un elemento <th> de manera dinámica
 * y en orden de prioridad:
 * 1) column.thStyles.
 * 2) props.styles.header.
 * @param column Columna de la cual verificar la propiedad thStyles.
 * @return Declaraciones CSS del encabezado de columna.
 */
function buildThStyles(column: TableColumn<T>): string {
  // Si no se definieron estilos a aplicar, retorna.
  if (!column.thStyles && !props.styles) return '';

  const columnStyles = column.thStyles;
  const headerStyles = props.styles ? props.styles.header : ({} as TableHeaderStyles);

  const stylesMap: Record<string, string> = {};

  if (columnStyles)
    Object.keys(columnStyles).forEach((style) => {
      if (!columnStyles[style as keyof TableThStyles]) return; // Si no hay un valor establecido, retorna.

      stylesMap[style] = columnStyles[style as keyof TableThStyles]!;
    });

  if (headerStyles)
    Object.keys(headerStyles).forEach((style) => {
      if (stylesMap[style]) return; // Si existe un valor con esta clave ya asignado, por prioridad, retorna.
      if (!headerStyles[style as keyof TableHeaderStyles]) return; // Si no hay un valor establecido, retorna.

      stylesMap[style] = headerStyles[style as keyof TableHeaderStyles]!;
    });

  const generatedStyles: string[] = [];
  Object.keys(stylesMap).forEach((style: string) => {
    const styleName = STYLES_FIELD_MAP[style];
    if (!styleName) return;

    generatedStyles.push(`${styleName}: ${stylesMap[style]};`);
  });

  return generatedStyles.join(' ');
}

/**
 * Construye los estilos de un elemento <td> de manera dinámica
 * y en orden de prioridad:
 * 1) column.tdStyles.
 * 2) props.styles.body.
 * @param column Columna de la cual verificar la propiedad tdStyles.
 * @return Declaraciones CSS de la celda de datos.
 */
function buildTdStyles(column: TableColumn<T>): string {
  // Si no se definieron estilos a aplicar, retorna.
  if (!column.tdStyles && !props.styles) return '';

  const columnStyles = column.tdStyles;
  const bodyStyles = props.styles ? props.styles.body : ({} as TableBodyStyles);

  const stylesMap: Record<string, string> = {};

  if (columnStyles)
    Object.keys(columnStyles).forEach((style) => {
      if (!columnStyles[style as keyof TableTdStyles]) return; // Si no hay un valor establecido, retorna.

      stylesMap[style] = columnStyles[style as keyof TableTdStyles]!;
    });

  if (bodyStyles)
    Object.keys(bodyStyles).forEach((style) => {
      if (stylesMap[style]) return; // Si existe un valor con esta clave ya asignado, por prioridad, retorna.
      if (!bodyStyles[style as keyof TableBodyStyles]) return; // Si no hay un valor establecido, retorna.

      stylesMap[style] = bodyStyles[style as keyof TableBodyStyles]!;
    });

  const generatedStyles: string[] = [];
  Object.keys(stylesMap).forEach((style: string) => {
    const styleName = STYLES_FIELD_MAP[style];
    if (!styleName) return;

    generatedStyles.push(`${styleName}: ${stylesMap[style]};`);
  });

  return generatedStyles.join(' ');
}

/**
 * Construye los estilos de la región desplazable.
 * @return Declaraciones CSS de la región.
 */
function buildTableWrapperStyles(): string {
  // Si no se definieron estilos a aplicar, retorna.
  if (!props.styles) return '';

  const headerStyles = props.styles ? props.styles.header : ({} as TableHeaderStyles);

  const stylesMap: Record<string, string> = {};

  if (headerStyles)
    Object.keys(headerStyles).forEach((style) => {
      if (!headerStyles[style as keyof TableHeaderStyles]) return; // Si no hay un valor establecido, retorna.

      stylesMap[style] = headerStyles[style as keyof TableHeaderStyles]!;
    });

  const generatedStyles: string[] = [];
  Object.keys(stylesMap).forEach((style: string) => {
    const styleName = STYLES_FIELD_MAP[style];
    if (!styleName) return;

    generatedStyles.push(`${styleName}: ${stylesMap[style]};`);
  });

  return generatedStyles.join(' ');
}

defineExpose({ fetchData });
</script>

<style scoped lang="scss">
.table-message {
  padding: 12px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  color: var(--app-text-secondary);
}
.table-message button {
  min-height: 40px;
  border: 1px solid var(--app-border);
  border-radius: var(--radius-control, 8px);
  background: var(--app-surface);
  color: var(--app-text-secondary);
  cursor: pointer;
}
.mobile-rows {
  display: none;
}
button:focus-visible {
  outline: 2px solid var(--button-primary);
  outline-offset: 2px;
}
@media (max-width: 1100px) {
  .mobile-rows {
    display: grid;
    gap: 12px;
  }
  .table-wrapper.has-mobile:not(.showing-state) {
    display: none;
  }
  .table-wrapper.has-mobile.showing-state thead {
    display: none;
  }
  .basic-table-container .pagination-container {
    padding: 12px 4px;
    flex-wrap: wrap;
    justify-content: center;
    gap: 12px;
  }
  .basic-table-container .pagination-container .right-container {
    gap: 4px;
  }
  .basic-table-container .pagination-container .right-container button.pagination-btn {
    min-width: 38px;
    height: 40px;
  }
}

.basic-table-container {
  width: 100%;
  height: 100%;
  min-height: 0;
  flex: 1;

  display: flex;
  flex-direction: column;

  .table-wrapper {
    width: 100%;
    height: 100%;
    min-height: 0;
    flex: 1;
    overflow: auto;

    table.table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      position: relative;

      thead {
        tr {
          th {
            height: 40px;
            color: var(--app-text-secondary);
            font-weight: 600;
            font-size: 0.85rem;
            background-color: var(--app-table-surface, var(--app-surface));
            border: 1px solid var(--app-border);
            border-width: 0 0 1px 0;
            position: sticky;
            top: 0;
            padding: 0 16px;
            z-index: 2;
            text-align: left;
            white-space: nowrap;

            transition: all 0.2s ease;

            &:first-child {
              border-width: 0 0 1px 0;
            }

            &:last-child {
              border-width: 0 0 1px 0;
            }

            &.sorteable {
              cursor: pointer;

              &:hover {
                background-color: var(--app-surface-muted);
              }
            }

            &.min-width {
              width: 1%;
              text-wrap: nowrap;
            }
          }
        }
      }

      tbody {
        tr {
          td {
            white-space: nowrap;
            height: 56px;
            font-size: 0.9rem;
            background-color: var(--app-table-surface, var(--app-surface));
            border: 1px solid var(--app-border);
            color: var(--app-text-secondary);
            font-weight: 400;
            border-width: 0 0 1px 0;
            padding: 0 16px;

            &.align-center {
              text-align: center;
            }

            &.align-right {
              text-align: right;
            }

            &.min-width {
              width: 1%;
              text-wrap: nowrap;
            }

            &:first-child {
              border-width: 0 0 1px 0;
            }

            &:last-child {
              border-width: 0 0 1px 0;
            }
          }

          &.clickable {
            cursor: pointer;

            &:hover {
              td {
                background-color: var(--app-surface-muted);
              }
            }
          }
        }
      }

      &.table-with-state {
        height: 100%;

        thead {
          height: 1px;
        }

        .table-state-row,
        .table-state-cell {
          height: 100%;
        }

        .table-state-cell {
          padding: 0;
          white-space: normal;
          text-align: center;
        }

        .table-state {
          width: 100%;
          height: 100%;
          min-height: 200px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          overflow-wrap: anywhere;
        }
      }
    }

    &.no-pagination {
      border-bottom-left-radius: 8px;
      border-bottom-right-radius: 8px;
    }
  }

  .pagination-container {
    width: 100%;
    flex-wrap: wrap;

    flex-shrink: 0;
    padding: 12px 16px;

    border: 1px solid var(--app-border);
    border-width: 0px 0 0;

    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;

    .left-container {
      display: flex;
      align-items: center;

      .pagination-config-container {
        display: flex;
        align-items: center;
        gap: 8px;

        span.showing,
        span.pagination-info {
          font-size: 0.85rem;
          line-height: 0.85rem;
          font-weight: 400;
          color: var(--app-text-secondary);
        }

        .select-container {
          min-width: 64px;
        }
      }
    }

    .right-container {
      display: flex;
      align-items: center;
      gap: 8px;

      button.pagination-btn {
        display: flex;
        align-items: center;
        justify-content: center;

        width: 34px;
        height: 32px;
        border: 1px solid var(--app-border-strong);
        background-color: var(--app-surface);
        border-radius: var(--radius-control, 8px);
        cursor: pointer;
        font-size: 0.85rem;

        transition: all 0.2s ease-out;

        &.start-end-btn {
          width: 40px;
        }

        &.index-btn {
          width: 32px;
        }

        :deep(.svg-container) {
          width: 20px;
          height: 20px;

          svg {
            height: 20px;
            width: 20px;
            color: var(--app-text-secondary);
          }
        }

        &:hover {
          background-color: var(--app-surface-muted);
        }

        &.selected {
          font-weight: 500;
          background-color: var(--button-primary);
          color: var(--button-primary-text);
          pointer-events: none;
        }
      }
    }
  }
}

.basic-table-container--contained {
  height: auto;
  overflow: hidden;

  .table-wrapper,
  .mobile-rows {
    min-height: 0;
    height: auto;
    flex: 1;
    overflow: auto;
    overscroll-behavior: contain;
    align-content: start;
  }

  .pagination-container {
    flex: none;
  }
}
@media (max-height: 500px) and (min-width: 701px) {
  .basic-table-container .pagination-container {
    padding: 8px 0 0;
    gap: 4px;
    justify-content: space-between;
  }
  .basic-table-container .pagination-container .pagination-config-container span.showing {
    display: none;
  }
}
</style>
