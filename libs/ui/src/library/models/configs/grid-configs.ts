/** The row height, in pixels, that `GridConfigsProvider` gives every grid. */
export const DEFAULT_GRID_ROW_HEIGHT = 41.6;

/** The row height, in pixels, of a `compact` data grid whose `rowHeight` is the default. */
export const COMPACT_GRID_ROW_HEIGHT = 32;

export type GridConfigs = {
  loadingDisplayText?: string;
  messageOnEmpty?: string;
  messageOnFailed?: string;
  messageOnLazyLoad?: string;
  recordBlockSize: number;
  rowHeight: number;
  rowsToDisplay: number;
};
