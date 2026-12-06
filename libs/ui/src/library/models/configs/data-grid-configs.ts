import { GridConfigs } from './grid-configs';

/** How tightly a data grid sets its rows. See `DataGridConfigs.density`. */
export type DataGridDensity = 'comfortable' | 'compact';

export type DataGridConfigs = GridConfigs & {
  /**
   * Hidden header text for an `actions` column whose `headerName` is empty, so screen readers can
   * name the column. A translation key or plain text. Defaults to `Actions`.
   */
  actionsColumnText?: string;
  /**
   * How tightly the grid sets its rows. `compact` uses 32px rows and tighter cell padding, for
   * dense screens. A `rowHeight` other than the default 41.6px still wins, in either density.
   * Defaults to `comfortable`.
   */
  density?: DataGridDensity;
  /**
   * Keeps the first visible data column in place while the grid scrolls sideways. The selection
   * column of a multi-select grid stays with it. Defaults to `false`.
   */
  pinFirstColumn?: boolean;
  /**
   * What screen readers hear after Ctrl+C or Cmd+C copies rows, as a translation key or plain text.
   * `{{ count }}` is replaced by the number of rows copied. Defaults to `Copied {{ count }} rows`.
   */
  copiedText?: string;
  /** The same text when exactly one row was copied. Defaults to `Copied 1 row`. */
  copiedRowText?: string;
  /** Drops the grid's outline and rounded corner, for a grid that sits inside a card of its own. */
  hideBorders?: boolean;
  /**
   * The grid's accessible name, as a translation key or plain text, such as `Customers`. Screen
   * readers announce it when focus enters the grid. No default: a grid without it has no name.
   */
  gridLabel?: string;
  hideColumnHeaders?: boolean;
  multiSelect?: boolean;
  /**
   * Track size of the selection column. Defaults to `min-content`, the checkbox plus the row's
   * padding. A range such as `minmax(1.5rem, min-content)` only reaches its upper bound when the
   * grid has width to spare; in a narrow grid it stays at the minimum, and the row's padding then
   * leaves the checkbox no room at all.
   */
  multiSelectSize?: string;
  /**
   * Whether a double click on a row, or Enter on the focused row, opens its record, in the
   * framework's list views. The grid emits `rowActivated` either way. Defaults to `true`.
   */
  openOnDoubleClick?: boolean;
  /**
   * The accessible name of the header checkbox that selects every loaded row, as a translation key
   * or plain text. Defaults to `Select all rows`.
   */
  selectAllText?: string;
  selectOnClick?: boolean;
  /**
   * The accessible name of each row's selection checkbox, as a translation key or plain text.
   * Defaults to `Select row`.
   */
  selectRowText?: string;
  showMessageOnEmpty?: boolean;
  /**
   * Shows a footer under the rows with the total number of records, when `getData` returns
   * `{ items, totalRows }`. A plain array has no total, so the footer stays hidden. Defaults to `false`.
   */
  showTotalRows?: boolean;
  /**
   * The footer text, as a translation key or plain text. `{{ count }}` is replaced by the total,
   * formatted in the application's language. Defaults to `{{ count }} records`.
   */
  totalRowsText?: string;
  /** The footer text when the total is exactly 1. Defaults to `{{ count }} record`. */
  totalRowText?: string;
  /**
   * Hidden text a boolean cell gives screen readers for a true value, when its column sets no
   * `trueText`. A translation key or plain text. Defaults to `Yes`.
   */
  booleanTrueText?: string;
  /** The same for a false value, when the column sets no `falseText`. Defaults to `No`. */
  booleanFalseText?: string;
  /**
   * Shows a button at the end of the header that opens the column chooser, where the user hides
   * and shows columns. See `IGridColumn.hideable`. Defaults to `false`.
   */
  columnChooser?: boolean;
  /**
   * The column chooser button's accessible name and tooltip, and the chooser's name, as a
   * translation key or plain text. Defaults to `Choose columns`.
   */
  columnChooserText?: string;
  /**
   * The text of the chooser's button that shows every column and clears every width again, as a
   * translation key or plain text. Defaults to `Reset columns`.
   */
  resetColumnsText?: string;
  /**
   * Gives each header cell a handle at its end edge that resizes the column, by dragging or with
   * the arrow keys. The selection and `actions` columns have none. Defaults to `false`.
   */
  resizableColumns?: boolean;
  /**
   * The resize handle's accessible name, as a translation key or plain text. `{{ column }}` is
   * replaced by the column's translated header. Defaults to `Resize {{ column }}`.
   */
  resizeColumnText?: string;
  /**
   * Saves the hidden columns and the column widths in `localStorage` under
   * `zambon-dev.grid.{columnsStateKey}`, and restores them when the grid starts. Use a key unique
   * to the grid. No default: without it nothing is saved.
   */
  columnsStateKey?: string;
  /**
   * Makes the column headings sort buttons. A click sorts by the column, ascending, then descending,
   * then no longer. The dataset sends the sort to `getData` as `sort: { [field]: 'asc' | 'desc' }`,
   * and the API sorts. See `IGridColumn.sortable` and `sortField`. Defaults to `false`.
   */
  sortable?: boolean;
  /**
   * Shows a search box above the grid. What the user types reaches `getData` as `search` once
   * typing pauses, and the API matches it. Defaults to `false`.
   */
  quickSearch?: boolean;
  /**
   * The search box's accessible name and placeholder, as a translation key or plain text. Defaults
   * to `Search`.
   */
  quickSearchText?: string;
};
