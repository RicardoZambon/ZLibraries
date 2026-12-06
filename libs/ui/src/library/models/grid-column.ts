import { TemplateRef } from '@angular/core';
import type { BadgeIntent } from '../components/badge/badge.component';

/** How a grid column formats its values. See {@link IGridColumn.type}. */
export type GridColumnType =
  'text' | 'number' | 'currency' | 'percent' | 'date' | 'datetime' | 'boolean' | 'enum' | 'badge' | 'actions';

/** Where a grid column places its cells and header. */
export type GridColumnAlign = 'start' | 'center' | 'end';

/**
 * One button of an `actions` column. See {@link IGridColumn.actions}.
 *
 * The grid renders it as a compact icon-only button in each row. A click runs `handler` with the
 * row's data. It does not focus, select or open the row.
 */
export interface IGridRowAction<TRowData = any> {
  /** Font Awesome classes of the icon, such as `fa-solid fa-pen`. */
  icon: string;
  /** The button's accessible name and its tooltip, as a translation key or plain text. */
  label: string;
  /** Runs when the button is clicked, with the data of the button's row. */
  handler: (rowData: TRowData) => void;
  /** `danger` colours the icon for a destructive action, such as delete. Defaults to `default`. */
  intent?: 'default' | 'danger';
  /** Whether the button shows in a row. Defaults to always. */
  visible?: (rowData: TRowData) => boolean;
  /** Whether the button is disabled in a row. Defaults to never. A disabled grid disables it too. */
  disabled?: (rowData: TRowData) => boolean;
}

/** One column of `lib-data-grid`, declared in the dataset's `columns`. */
export interface IGridColumn {
  /** CSS classes added to every cell of the column. */
  customClass?: string;
  /** The row property the column shows. May be a dot path, such as `customer.name`. */
  field: string;
  /** The column heading, as a translation key or plain text. */
  headerName: string;
  /** The CSS grid track size of the column. Defaults to `minmax(0,1fr)`. */
  size?: string;
  /** The measured width in pixels, set by the grid to line the header up. Do not set it yourself. */
  realSize?: number;
  /** Renders the cells yourself. Receives `rowData` and `column`. Wins over `type`. */
  template?: TemplateRef<any>;

  /**
   * How the cells format the value, in the application's language. Without a type the value shows
   * as it is.
   *
   * - `text`: the value as it is.
   * - `number`: grouped digits, up to 2 decimals unless `decimals` says otherwise.
   * - `currency`: an amount in `currency`, such as `R$ 1.234,50`.
   * - `percent`: a ratio as a percentage, so `0.15` shows `15%`.
   * - `date` and `datetime`: a short date, and the time for `datetime`. See `utc`.
   * - `boolean`: a check icon for true, nothing for false. See `trueText` and `falseText`.
   * - `enum`: the translated `enumValues` entry for the value.
   * - `badge`: the same text as `enum`, in a `lib-badge` coloured by `badgeIntents`.
   * - `actions`: a button per entry of `actions` instead of a value. `field` may be `''`.
   *
   * Empty values show an empty cell. A value the type cannot read shows as it is.
   */
  type?: GridColumnType;
  /** Most digits after the decimal separator, for `number`, `currency` and `percent`. */
  decimals?: number;
  /** Fewest digits after the decimal separator, for `number`, `currency` and `percent`. */
  minDecimals?: number;
  /** ISO 4217 code of the currency, such as `BRL` or `USD`, for `currency`. */
  currency?: string;
  /**
   * For `date` and `datetime`: the value is in UTC but carries no zone marker, as the API sends it.
   * The cell shows it in the user's time zone. A value with `Z` or an offset is read as it is.
   */
  utc?: boolean;
  /** For `enum` and `badge`: a translation key per value. A value not listed shows as it is. */
  enumValues?: Record<string | number, string>;
  /** For `badge`: the badge intent per value. Values not listed are `neutral`. */
  badgeIntents?: Record<string | number, BadgeIntent>;
  /**
   * For `boolean`: text read out to screen readers for a true value, as a translation key or
   * plain text. It is hidden on screen. Without it a screen reader hears nothing for the cell.
   */
  trueText?: string;
  /** For `boolean`: text read out to screen readers for a false value. See `trueText`. */
  falseText?: string;
  /**
   * For `actions`: the buttons each row shows, in order. The column's `size` defaults to
   * `min-content` rather than `minmax(0,1fr)`.
   */
  actions?: IGridRowAction[];
  /**
   * Where the cells and the header sit. Defaults to `end` for `number`, `currency`, `percent` and
   * `actions`, `center` for `boolean`, and `start` otherwise.
   */
  align?: GridColumnAlign;
  /**
   * Starts the column hidden. The user can show it again from the column chooser, when the grid
   * has one. Ignored when `hideable` is `false`. Defaults to `false`.
   */
  hidden?: boolean;
  /**
   * Whether the user can hide the column from the column chooser. Set `false` for a column the user
   * must always see, such as the record's name. Defaults to `true`, and to `false` for `actions`.
   */
  hideable?: boolean;
  /**
   * Whether a click on the heading sorts by the column, in a grid whose `sortable` setting is on.
   * Set `false` for a column the API cannot sort, such as one filled in after the query. Defaults
   * to `true`, and to `false` for `actions`.
   */
  sortable?: boolean;
  /**
   * The field name the API sorts by when the user sorts by this column. Defaults to `field` with its
   * dot path flattened, as a flattened list model names it: `customer.name` sorts by `customerName`.
   * Set it when the API names the field otherwise.
   */
  sortField?: string;
}

/**
 * What a grid with `columnsStateKey` keeps in `localStorage`: the fields of the hidden columns and
 * the width in pixels of each resized column, by field.
 */
export interface IGridColumnsState {
  /** The `field` of each column the user hid. */
  hidden: string[];
  /** The width in pixels of each column the user resized, keyed by `field`. */
  widths: Record<string, number>;
}
