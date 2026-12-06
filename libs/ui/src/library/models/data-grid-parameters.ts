export interface IListParameters extends ISummaryParameters {
  endRow: number;
  /** The quick search text, trimmed. Absent when the user searches for nothing. */
  search?: string;
  /** The sort, as `{ [field]: 'asc' | 'desc' }`. Absent when the grid is not sorted. */
  sort?: { [key: string]: string };
  startRow: number;
}

export interface ISummaryParameters {
  filters?: { [key: string]: string };
}

/** Which way a grid column sorts. */
export type GridSortDirection = 'asc' | 'desc';

/** The sort a grid asks its dataset for: one field and a direction. */
export interface IGridSort {
  /** The field the API sorts by: the column's `sortField`, or its `field`. */
  field: string;
  direction: GridSortDirection;
}
