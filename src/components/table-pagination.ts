export const GRID_PAGE_SIZES = [5, 10, 15, 20];
export const DEFAULT_GRID_PAGE_SIZE = 10;

export interface Pagination {
  offset: number;
  limit: number | null;
}

export interface PaginatedData<T> {
  items: T[];
  total: number;
}
