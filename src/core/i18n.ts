import { createI18n } from 'vue-i18n';

export const i18n = createI18n({
  legacy: false,
  locale: 'es-AR',
  messages: {
    'es-AR': {
      app: {
        retry: 'Reintentar',
        showing: 'Mostrando',
        of: 'de',
        results: 'resultados',
        firstPagination: 'Primera página',
        previousPagination: 'Página anterior',
        nextPagination: 'Página siguiente',
        lastPagination: 'Última página',
        tableLoadingLabel: 'Cargando…',
        noTableDataDefaultLabel: 'No hay resultados.',
        search: 'Buscar',
        filters: 'Filtros adicionales',
        refreshTable: 'Actualizar datos',
        filterTitle: 'Filtros adicionales',
        all: 'Todos',
        clearFilters: 'Limpiar filtros',
        cancel: 'Cancelar',
        applyFilters: 'Aplicar filtros',
        newestFirst: 'Más recientes primero',
        oldestFirst: 'Más antiguos primero',
      },
      operation: {
        loadFailed: 'No se pudieron cargar los datos.',
        previousData: 'Se muestran los datos previos.',
        pageSize: 'Filas por página',
        page: 'Página',
        resultCount: '0 resultados | 1 resultado | {count} resultados',
      },
      listTools: {
        tableRegion: 'Tabla de registros',
        clearSearch: 'Limpiar búsqueda',
        remove: 'Quitar {filter}',
        filtersApplied: 'Filtros adicionales ({count})',
      },
      auth: { togglePassword: 'Mostrar u ocultar contraseña' },
    },
  },
});
