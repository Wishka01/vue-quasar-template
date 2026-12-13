import type { ExampleRecord } from './records.models';

const examples: ExampleRecord[] = [
  { id: 'R-001', name: 'Revisión de documentación', category: 'Administración' },
  { id: 'R-002', name: 'Actualización de inventario', category: 'Operaciones' },
  { id: 'R-003', name: 'Seguimiento de solicitudes', category: 'Soporte' },
  { id: 'R-004', name: 'Verificación de entregas', category: 'Operaciones' },
  { id: 'R-005', name: 'Validación de accesos', category: 'Administración' },
  { id: 'R-006', name: 'Revisión de incidencias', category: 'Soporte' },
  { id: 'R-007', name: 'Planificación de turnos', category: 'Operaciones' },
  { id: 'R-008', name: 'Consolidación de informes', category: 'Administración' },
  { id: 'R-009', name: 'Actualización de la base de ayuda', category: 'Soporte' },
  { id: 'R-010', name: 'Cierre de pendientes', category: 'Operaciones' },
  { id: 'R-011', name: 'Control de vencimientos', category: 'Administración' },
  { id: 'R-012', name: 'Revisión de respuestas', category: 'Soporte' },
];

/**
 * Entrega el catálogo ficticio utilizado por la pantalla de ejemplo.
 * @return Filas de ejemplo con referencias nuevas para el consumidor.
 */
export async function listExamples(): Promise<ExampleRecord[]> {
  return examples.map((record) => ({ ...record }));
}
