<template>
  <BasicDialogContainer
    :model-value="open"
    :title="t('app.filterTitle')"
    :styles="dialogStyles"
    @update:model-value="emit('update:open', $event)"
    @show="resetDraft"
  >
    <div class="filters-grid">
      <label
        v-for="field in fields"
        :key="field.key"
        class="filter-field"
        :class="{ 'filter-field--multiple': field.type === 'multiselect' }"
      >
        <span>{{ field.label }}</span>
        <input
          v-if="field.type === 'text'"
          :value="draft[field.key] ?? ''"
          type="text"
          maxlength="200"
          :placeholder="field.placeholder"
          @input="setTextValue(field.key, $event)"
        />
        <q-select
          v-else-if="field.type === 'multiselect'"
          :model-value="getMultipleValue(draft[field.key])"
          :options="field.options ?? []"
          :aria-label="field.label"
          :placeholder="t('app.all')"
          multiple
          use-chips
          emit-value
          map-options
          clearable
          outlined
          dense
          @update:model-value="(value) => setMultipleValue(field.key, value)"
        >
          <template v-if="getMultipleValue(draft[field.key]).length === 0" #selected>
            <span>{{ t('app.all') }}</span>
          </template>
          <template #option="scope">
            <q-item v-bind="scope.itemProps">
              <q-item-section avatar>
                <q-icon
                  :name="scope.selected ? 'check_box' : 'check_box_outline_blank'"
                  aria-hidden="true"
                />
              </q-item-section>
              <q-item-section>{{ scope.opt.label }}</q-item-section>
            </q-item>
          </template>
        </q-select>
        <BasicSelect
          v-else
          :model-value="getSingleValue(draft[field.key])"
          :options="field.options ?? []"
          :placeholder="field.placeholder ?? t('app.all')"
          :aria-label="field.label"
          clearable
          @update:model-value="(value) => setSelectValue(field.key, value)"
        />
      </label>

      <label v-if="showSort !== false" class="filter-field">
        <span>{{
          t(draft.sort_field && draft.sort_field !== 'CREATED' ? 'sla.direction' : 'app.sortOrder')
        }}</span>
        <BasicSelect v-model="draftSortDirection" :options="sortOptions" />
      </label>
    </div>

    <template #actions>
      <button type="button" class="secondary-action clear-action" @click="clearDraft">
        {{ t('app.clearFilters') }}
      </button>
      <button type="button" class="secondary-action" @click="emit('update:open', false)">
        {{ t('app.cancel') }}
      </button>
      <button type="button" class="primary-action" @click="applyFilters">
        {{ t('app.applyFilters') }}
      </button>
    </template>
  </BasicDialogContainer>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { QItem, QItemSection, QSelect } from 'quasar';
import BasicDialogContainer, { type BasicDialogContainerStyles } from './BasicDialogContainer.vue';
import BasicSelect, { type SelectOption } from './BasicSelect.vue';

export type FilterValue = string | boolean | string[] | null;
type SelectableFilterValue = string | boolean;
export type SortDirection = 'ASC' | 'DESC';

export interface TableFilterField {
  key: string;
  label: string;
  type: 'text' | 'select' | 'multiselect';
  placeholder?: string;
  options?: SelectOption<SelectableFilterValue>[];
}

const props = defineProps<{
  open: boolean;
  fields: TableFilterField[];
  values: Record<string, FilterValue>;
  sortDirection: SortDirection;
  showSort?: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  apply: [values: Record<string, FilterValue>, sortDirection: SortDirection];
}>();

const { t } = useI18n();
const draft = reactive<Record<string, FilterValue>>({});
const draftSortDirection = ref<SortDirection>('DESC');

const sortOptions = computed<SelectOption<SortDirection>[]>(() => [
  {
    label: t(
      draft.sort_field && draft.sort_field !== 'CREATED' ? 'sla.descending' : 'app.newestFirst',
    ),
    value: 'DESC',
  },
  {
    label: t(
      draft.sort_field && draft.sort_field !== 'CREATED' ? 'sla.ascending' : 'app.oldestFirst',
    ),
    value: 'ASC',
  },
]);

const dialogStyles: BasicDialogContainerStyles = {
  dialog: { width: '560px' },
};

/**
 * Copia los criterios confirmados al abrir, incluida la búsqueda visible del listado.
 */
function resetDraft() {
  Object.keys(draft).forEach((key) => delete draft[key]);
  Object.assign(draft, props.values);
  props.fields.forEach((field) => {
    draft[field.key] = props.values[field.key] ?? null;
  });
  draftSortDirection.value = props.sortDirection;
}

/**
 * Limpia el borrador sin modificar el orden elegido ni aplicar cambios todavía.
 */
function clearDraft() {
  props.fields.forEach(({ key }) => {
    draft[key] = null;
  });
}

/**
 * Guarda un criterio de texto en el borrador.
 * @param key Clave del filtro.
 * @param event Evento del campo de texto.
 */
function setTextValue(key: string, event: Event) {
  const value = (event.target as HTMLInputElement).value.trimStart();
  draft[key] = value || null;
}

/**
 * Guarda la opción seleccionada en el borrador.
 * @param key Clave del filtro.
 * @param value Opción emitida por el selector.
 */
function setSelectValue(key: string, value: unknown) {
  draft[key] = typeof value === 'string' || typeof value === 'boolean' ? value : null;
}

/**
 * Recupera únicamente un valor escalar para los selectores simples existentes.
 * @param value Criterio almacenado en el borrador.
 * @return Valor simple o ausencia de selección.
 */
function getSingleValue(value: FilterValue | undefined): SelectableFilterValue | null {
  return typeof value === 'string' || typeof value === 'boolean' ? value : null;
}

/**
 * Recupera la selección múltiple sin transformar una ausencia en un criterio oculto.
 * @param value Criterio almacenado en el borrador.
 * @return Lista seleccionada o lista vacía para todos.
 */
function getMultipleValue(value: FilterValue | undefined): string[] {
  return Array.isArray(value) ? value : [];
}

/**
 * Conserva la lista emitida por el selector sin mutar los criterios ya aplicados.
 * @param key Clave del filtro múltiple.
 * @param value Nueva selección o limpieza del control.
 */
function setMultipleValue(key: string, value: unknown): void {
  draft[key] = Array.isArray(value)
    ? [...new Set(value.filter((item): item is string => typeof item === 'string'))]
    : [];
}

/**
 * Emite los criterios confirmados y cierra el diálogo.
 */
function applyFilters() {
  emit('apply', { ...draft }, draftSortDirection.value);
  emit('update:open', false);
}
</script>

<style scoped lang="scss">
.filters-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.filter-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;

  > span {
    color: var(--app-text);
    font-size: 0.875rem;
    font-weight: 500;
  }

  > input {
    width: 100%;
    height: 44px;
    padding: 0 12px;
    color: var(--app-text);
    background: var(--app-surface);
    border: 1px solid var(--app-border-strong);
    border-radius: var(--radius-control, 8px);
    outline: none;

    &:focus {
      border-color: var(--button-primary);
    }
  }
}
.filter-field--multiple {
  grid-column: 1 / -1;
}

.secondary-action,
.primary-action {
  min-height: var(--dialog-action-height, 44px);
  padding: 0 16px;
  border-radius: var(--radius-control, 8px);
  cursor: pointer;
  font-weight: 500;
}

.secondary-action {
  color: var(--app-text);
  background: transparent;
  border: 0;
}

.clear-action {
  margin-right: auto;
  color: var(--button-primary);
}

.primary-action {
  color: var(--button-primary-text);
  background: var(--button-primary);
  border: 1px solid var(--button-primary);
  font-weight: 600;
}

button:focus-visible {
  outline: 2px solid var(--button-primary);
  outline-offset: 2px;
}

@media (max-width: 600px) {
  .filters-grid {
    grid-template-columns: 1fr;
  }
}
</style>
