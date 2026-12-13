<template>
  <div class="module-list-tools">
    <div class="tools-row">
      <div class="search-field">
        <label :for="searchId">{{ t('app.search') }}</label>
        <div class="search-input">
          <q-icon name="search" aria-hidden="true" />
          <input
            :id="searchId"
            v-model="draft"
            type="search"
            maxlength="200"
            :placeholder="placeholder"
            @input="scheduleSearch"
            @keydown.enter.prevent="submitSearch"
          />
          <button
            v-if="draft"
            type="button"
            :aria-label="t('listTools.clearSearch')"
            @click="clearSearch"
          >
            <q-icon name="close" />
          </button>
        </div>
      </div>
      <div class="tools-actions">
        <button
          type="button"
          class="tool-button"
          :disabled="disabled"
          :aria-label="
            additionalFilterCount
              ? t('listTools.filtersApplied', { count: additionalFilterCount })
              : t('app.filters')
          "
          @click="emit('filters')"
        >
          <span v-html="TABLE_FILTERS_BTN" aria-hidden="true" />
          <span v-if="additionalFilterCount" class="filter-count" aria-hidden="true">{{
            additionalFilterCount
          }}</span>
          <q-tooltip>{{ t('app.filters') }}</q-tooltip>
        </button>
        <button
          type="button"
          class="tool-button"
          :aria-label="t('app.refreshTable')"
          :disabled="refreshing"
          @click="emit('refresh')"
        >
          <span v-html="TABLE_REFRESH_BTN" /><q-tooltip>{{ t('app.refreshTable') }}</q-tooltip>
        </button>
      </div>
    </div>
    <div v-if="chips.length" class="active-filters">
      <div class="filter-chips">
        <button
          v-for="chip in chips"
          :key="chip.key"
          type="button"
          class="filter-chip"
          :aria-label="t('listTools.remove', { filter: chip.label })"
          @click="remove(chip.key)"
        >
          <span>{{ chip.label }}</span><q-icon name="close" aria-hidden="true" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { TABLE_FILTERS_BTN, TABLE_REFRESH_BTN } from './table-icons';
import type { FilterValue, TableFilterField } from './TableFiltersDialog.vue';

const props = defineProps<{
  values: Record<string, FilterValue>;
  fields: TableFilterField[];
  placeholder?: string;
  disabled?: boolean;
  refreshing?: boolean;
}>();
const emit = defineEmits<{
  change: [values: Record<string, FilterValue>];
  filters: [];
  refresh: [];
}>();
const { t } = useI18n();
const searchId = useId();
const draft = ref(typeof props.values.search === 'string' ? props.values.search : '');
let timer: ReturnType<typeof setTimeout> | undefined;
watch(
  () => props.values.search,
  (value) => {
    clearTimeout(timer);
    draft.value = typeof value === 'string' ? value : '';
  },
);
onBeforeUnmount(() => clearTimeout(timer));
const chips = computed(() =>
  Object.entries(props.values)
    .filter(
      ([, value]) => value !== null && value !== '' && (!Array.isArray(value) || value.length > 0),
    )
    .map(([key, value]) => {
      const field = props.fields.find((item) => item.key === key);
      const label = key === 'search' ? t('app.search') : (field?.label ?? key);
      const text = Array.isArray(value)
        ? value
            .map((item) => field?.options?.find((option) => option.value === item)?.label ?? item)
            .join(', ')
        : (field?.options?.find((option) => option.value === value)?.label ?? String(value));
      return { key, label: `${label}: ${text}` };
    }),
);
const additionalFilterCount = computed(
  () =>
    chips.value.filter(
      ({ key }) => key !== 'search' && props.fields.some((field) => field.key === key),
    ).length,
);
/**
 * Programa una búsqueda sin emitir una consulta por cada pulsación.
 */
function scheduleSearch(): void {
  clearTimeout(timer);
  timer = setTimeout(submitSearch, 300);
}
/**
 * Confirma inmediatamente el texto visible y conserva los demás criterios.
 */
function submitSearch(): void {
  clearTimeout(timer);
  if ((props.values.search ?? '') !== draft.value.trim())
    emit('change', { ...props.values, search: draft.value.trim() });
}
/**
 * Vacía el buscador y cancela cualquier consulta todavía programada.
 */
function clearSearch(): void {
  draft.value = '';
  submitSearch();
}
/**
 * Elimina solamente el criterio seleccionado.
 * @param key Clave del criterio activo.
 */
function remove(key: string): void {
  if (key === 'search') {
    clearTimeout(timer);
    draft.value = '';
  }
  const values = { ...props.values };
  if (Array.isArray(values[key])) values[key] = [];
  else delete values[key];
  emit('change', values);
}
</script>

<style scoped lang="scss">
.module-list-tools {
  flex-shrink: 0;
  padding: 4px 12px 16px;
}

.tool-button {
  position: relative;
}
.filter-count {
  position: absolute;
  top: 1px;
  right: 1px;
  display: grid;
  place-items: center;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--button-primary);
  color: var(--button-primary-text);
  font-size: 0.65rem;
  font-weight: 700;
}
.tools-row {
  display: flex;
  align-items: end;
  gap: 16px;
}
.search-field {
  display: grid;
  gap: 6px;
  width: min(100%, 520px);
  min-width: 0;
  color: var(--app-text);
  font-size: 0.875rem;
}
.search-input {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 44px;
  border: 1px solid var(--app-border-strong);
  border-radius: var(--radius-control, 8px);
  background: var(--app-surface);
  padding: 0 12px;
}
.search-input:focus-within {
  outline: 2px solid var(--button-primary);
  outline-offset: 1px;
}
.search-input > .q-icon {
  font-size: 22px;
  color: var(--app-text-secondary);
}
.search-input input {
  border: 0;
  outline: 0;
  min-width: 0;
  width: 100%;
  color: var(--app-text);
  background: transparent;
  font: inherit;
}
.search-input input::-webkit-search-cancel-button {
  display: none;
}
.search-input button {
  padding: 0;
  width: 32px;
  height: 38px;
  flex-shrink: 0;
}
.tools-actions {
  margin-left: auto;
  margin-bottom: 6px;
  display: flex;
  gap: 8px;
}
button {
  cursor: pointer;
  color: var(--app-text);
  background: transparent;
  border: 0;
}
button:focus-visible {
  outline: 2px solid var(--button-primary);
  outline-offset: 2px;
}
.tool-button {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 4px;
  border: 1px solid transparent;
  border-radius: var(--radius-control, 8px);
}
.tool-button:hover:not(:disabled) {
  border-color: var(--app-border);
  background: var(--app-surface);
}
.tool-button:disabled {
  opacity: 0.45;
  cursor: default;
}
.tool-button span {
  display: flex;
  width: 20px;
  height: 20px;
}
.tool-button :deep(svg) {
  fill: none;
  stroke: currentColor;
  width: 100%;
  height: 100%;
}
.active-filters {
  margin-top: 14px;
  max-height: 140px;
  overflow: auto;
  padding: 2px;
}
.filter-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.filter-chip {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 36px;
  padding: 6px 12px;
  border-radius: 20px;
  border: 1px solid var(--app-border-strong);
  background: var(--app-selected);
  color: var(--button-primary);
  max-width: 100%;
  text-align: left;
}
.filter-chip span {
  overflow-wrap: anywhere;
  min-width: 0;
}
@media (max-width: 600px) {
  .module-list-tools {
    padding: 4px 4px 12px;
  }
  .tools-row {
    gap: 8px;
  }
  .tools-actions {
    gap: 4px;
  }
}
@media (max-height: 500px) and (min-width: 701px) {
  .tools-actions {
    margin-bottom: 3px;
  }
  :global(.client-grid-container:has(.active-filters)),
  :global(.partner-grid-container:has(.active-filters)),
  :global(.user-grid-container:has(.active-filters)) {
    min-height: 400px;
  }
  :global(.ticket-operation-page .ticket-workspace:has(.active-filters)) {
    min-height: 420px;
  }
  .module-list-tools {
    padding-block: 0 8px;
  }
  .search-field {
    position: relative;
    padding-top: 16px;
    font-size: 0.8rem;
    gap: 0;
  }
  .search-field > label {
    position: absolute;
    top: 0;
  }
  .search-input {
    height: 38px;
  }
  .active-filters {
    margin-top: 4px;
  }
  .filter-chip {
    min-height: 30px;
    padding-block: 3px;
  }
}
</style>
