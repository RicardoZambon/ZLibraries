import { TemplateRef } from '@angular/core';
import type { BadgeIntent } from '../components/badge/badge.component';

/** How a grid column formats its values. See {@link IGridColumn.type}. */
export type GridColumnType =
  'text' | 'number' | 'currency' | 'percent' | 'date' | 'datetime' | 'boolean' | 'enum' | 'badge';

/** Where a grid column places its cells and header. */
export type GridColumnAlign = 'start' | 'center' | 'end';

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
   * Where the cells and the header sit. Defaults to `end` for `number`, `currency` and `percent`,
   * `center` for `boolean`, and `start` otherwise.
   */
  align?: GridColumnAlign;
}
