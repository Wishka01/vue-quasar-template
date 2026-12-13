<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { QBtn, QTab, QTabs } from 'quasar';
import MainLayout from '../../../layouts/MainLayout.vue';
import BasicTable from '../../../components/BasicTable.vue';
import type { TableColumn } from '../../../components/BasicTable.vue';
import ModuleListTools from '../../../components/ModuleListTools.vue';
import TableFiltersDialog from '../../../components/TableFiltersDialog.vue';
import type { FilterValue, TableFilterField } from '../../../components/TableFiltersDialog.vue';
import { Core } from '../../../core/core';
import { signOut } from '../../session';
import type { ExampleRecord } from '../records.models';
import { listExamples } from '../records.service';

const { auth, ui } = Core.getInstance();
const session = auth.state;
const signingOut = ref(false);
const companyOptions = [{ label: 'Empresa de ejemplo', value: 'example' }];
const company = ref<string | null>('example');
const records = ref<ExampleRecord[]>([]);
const archive = ref(new Set<string>());
const tab = ref('active');
const filters = ref<Record<string, FilterValue>>({});
const filtersOpen = ref(false);
const pending = ref(false);
const columns: TableColumn<ExampleRecord>[] = [
  { label: 'Registro', field: 'name' },
  { label: 'Categoría', field: 'category' },
  { label: 'Acciones', field: 'actions' },
];

const user = computed(() =>
  session.value.status === 'authenticated' ? session.value.user : undefined,
);
const initials = computed(() => user.value?.name.slice(0, 2).toUpperCase() ?? 'DE');
const fields = computed<TableFilterField[]>(() => [
  {
    key: 'category',
    label: 'Categoría',
    type: 'select',
    options: [...new Set(records.value.map(({ category }) => category))].map((value) => ({
      label: value,
      value,
    })),
  },
]);
const rows = computed(() => {
  const { search, category } = filters.value;
  const term = typeof search === 'string' ? search.toLocaleLowerCase('es') : '';
  return records.value
    .filter((record) => archive.value.has(record.id) === (tab.value === 'archived'))
    .filter((record) => !category || record.category === category)
    .filter((record) => `${record.id} ${record.name}`.toLocaleLowerCase('es').includes(term))
    .map((value) => ({ value }));
});

/**
 * Recupera las filas de ejemplo y finaliza el indicador de carga.
 */
async function loadRecords() {
  if (pending.value) return;
  pending.value = true;
  try {
    records.value = await listExamples();
  } finally {
    pending.value = false;
  }
}

/**
 * Confirma y alterna el archivado de un registro de ejemplo.
 * @param record Registro sobre el que actúa la persona.
 */
async function changeArchive(record: ExampleRecord) {
  const archived = archive.value.has(record.id);
  const action = archived ? 'Restaurar' : 'Archivar';
  const confirmed = await ui.confirm(
    `${action} registro`,
    `${record.name} cambiará de pestaña en esta demostración.`,
    {
      confirmLabel: `${action} registro`,
      cancelLabel: 'Conservar registro',
      persistent: false,
    },
  );
  if (!confirmed) return;

  if (archived) archive.value.delete(record.id);
  else archive.value.add(record.id);
  ui.success(archived ? 'Registro restaurado.' : 'Registro archivado.');
}

/**
 * Confirma y revoca una sesión real conectada al servidor.
 */
async function closeSession() {
  if (signingOut.value) return;
  signingOut.value = true;
  try {
    const confirmed = await ui.confirm(
      '¿Cerrar sesión?',
      'Para volver al panel tendrás que iniciar sesión.',
      {
        confirmLabel: 'Cerrar sesión',
        cancelLabel: 'Seguir en el panel',
        persistent: false,
      },
    );
    if (!confirmed) return;

    await signOut();
    auth.clear();
    ui.info('Cerraste sesión.');
  } catch {
    ui.error('No pudimos cerrar la sesión. Intentá otra vez.');
  } finally {
    signingOut.value = false;
  }
}

onMounted(loadRecords);
</script>

<template>
  <MainLayout
    v-model:company="company"
    :user-name="user?.name ?? 'Demostración'"
    :email="user?.email ?? ''"
    :initials="initials"
    :authenticated="Boolean(user)"
    :companies="companyOptions"
    :signing-out="signingOut"
    @close-session="closeSession"
  >
    <main id="records" class="records">
      <header class="records-header">
        <div>
          <h1 id="records-title">Registros</h1>
          <p class="property-line">Datos de ejemplo para explorar la grilla y sus acciones.</p>
        </div>
      </header>

      <section class="catalog-card" aria-labelledby="records-title">
        <QTabs
          v-model="tab"
          align="left"
          dense
          no-caps
          class="catalog-tabs"
          aria-label="Vistas de registros"
        >
          <QTab name="active" label="Activos" />
          <QTab name="archived" label="Archivados" />
        </QTabs>

        <ModuleListTools
          :values="filters"
          :fields="fields"
          placeholder="Código o nombre"
          :refreshing="pending"
          @change="filters = $event"
          @filters="filtersOpen = true"
          @refresh="loadRecords"
        />
        <TableFiltersDialog
          v-model:open="filtersOpen"
          :values="filters"
          :fields="fields"
          sort-direction="ASC"
          :show-sort="false"
          @apply="filters = $event"
        />

        <BasicTable contained client-pagination :columns="columns" :rows="rows" :pending="pending">
          <template #cell-name="{ row }"
            ><span class="record-code">{{ row.value.id }}</span> {{ row.value.name }}</template
          >
          <template #cell-actions="{ row }">
            <QBtn
              flat
              no-caps
              :label="tab === 'archived' ? 'Restaurar' : 'Archivar'"
              @click="changeArchive(row.value)"
            />
          </template>
          <template #mobile="{ row }">
            <article class="record-card">
              <h3>
                <span class="record-code">{{ row.value.id }}</span> {{ row.value.name }}
              </h3>
              <p>{{ row.value.category }}</p>
              <QBtn
                flat
                no-caps
                :label="tab === 'archived' ? 'Restaurar' : 'Archivar'"
                @click="changeArchive(row.value)"
              />
            </article>
          </template>
        </BasicTable>
      </section>
    </main>
  </MainLayout>
</template>
