import { GridConfigs } from './grid-configs';

export type DataGridConfigs = GridConfigs & {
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
};
