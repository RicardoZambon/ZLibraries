import type { BadgeIntent } from '../components/badge/badge.component';
import type { GridColumnAlign, IGridColumn } from '../models/grid-column';
import { formatDateText, formatLocaleNumber, formatTimeText, parseIsoValue } from './locale-format';

/** What a typed grid cell shows, worked out by {@link formatGridCellValue}. */
export interface GridCellDisplay {
  /** How the row renders the cell: plain text, a check icon, or a badge. */
  kind: 'text' | 'boolean' | 'badge';
  /**
   * The text to show. When `translate` is `true` it is a translation key: an `enumValues` entry, or
   * the `trueText`/`falseText` of a boolean column. For a boolean cell it is the hidden text for
   * screen readers, and empty when the column gives none.
   */
  text: string;
  /** Whether `text` is a translation key that still has to go through the translate pipe. */
  translate: boolean;
  /** For a boolean cell, whether the value is true and the check icon shows. */
  checked?: boolean;
  /** For a badge cell, the badge intent. */
  intent?: BadgeIntent;
}

/** Texts a boolean cell falls back to when its column names none: the grid's settings. */
export interface GridCellTextDefaults {
  /** Hidden text for a true value, as a translation key or plain text. */
  trueText?: string;
  /** Hidden text for a false value, as a translation key or plain text. */
  falseText?: string;
}

/** A date with no time, `yyyy-MM-dd`: a calendar day, not an instant. */
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** A trailing `Z` or `+hh:mm` offset: the value already names its zone. */
const TIME_ZONE_MARKER = /(?:Z|[+-]\d{2}:?\d{2})$/i;

/** The alignment a column's cells and header take: the column's own, or the default for its type. */
export function getGridColumnAlign(column: IGridColumn): GridColumnAlign {
  if (column.align) {
    return column.align;
  }
  switch (column.type) {
    case 'number':
    case 'currency':
    case 'percent':
    case 'actions':
      return 'end';
    case 'boolean':
      return 'center';
    default:
      return 'start';
  }
}

/** Whether a column holds numbers, which are set in tabular figures so the digits line up. */
export function isNumericGridColumn(column: IGridColumn): boolean {
  return column.type === 'number' || column.type === 'currency' || column.type === 'percent';
}

/**
 * Formats a cell value by its column's `type`, in `locale`. A column with no type shows the value as
 * it is. `null`, `undefined` and `''` give an empty cell. A value the type cannot read, such as text
 * in a number column, falls back to the raw text. A boolean column with no `trueText`/`falseText`
 * uses `defaults`, so screen readers always hear something.
 */
export function formatGridCellValue(
  value: unknown,
  column: IGridColumn,
  locale: string,
  defaults: GridCellTextDefaults = {},
): GridCellDisplay {
  if (value === null || value === undefined || value === '') {
    return text('');
  }

  try {
    switch (column.type) {
      case 'number':
        return formatNumber(value, column, locale);
      case 'currency':
        return formatCurrency(value, column, locale);
      case 'percent':
        return formatPercent(value, column, locale);
      case 'date':
      case 'datetime':
        return formatDate(value, column, locale);
      case 'boolean':
        return formatBoolean(value, column, defaults);
      case 'enum':
      case 'badge':
        return formatEnum(value, column);
      default:
        return text(String(value));
    }
  } catch {
    // An unknown currency code or an out-of-range digit count makes Intl throw.
    return text(String(value));
  }
}

function text(value: string): GridCellDisplay {
  return { kind: 'text', text: value, translate: false };
}

function toNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/**
 * Fraction digits for `Intl.NumberFormat`. Only what the column sets is passed on, so a currency
 * keeps its own digits and a percent its whole numbers unless the column says otherwise.
 */
function fractionDigits(
  column: IGridColumn,
  defaultMin: (decimals: number) => number,
): { minimumFractionDigits?: number; maximumFractionDigits?: number } {
  const digits: { minimumFractionDigits?: number; maximumFractionDigits?: number } = {};
  if (column.decimals !== undefined) {
    digits.minimumFractionDigits = column.minDecimals ?? defaultMin(column.decimals);
    digits.maximumFractionDigits = Math.max(column.decimals, digits.minimumFractionDigits);
  } else if (column.minDecimals !== undefined) {
    digits.minimumFractionDigits = column.minDecimals;
  }
  return digits;
}

function formatNumber(value: unknown, column: IGridColumn, locale: string): GridCellDisplay {
  const number: number | null = toNumber(value);
  if (number === null) {
    return text(String(value));
  }
  return text(
    formatLocaleNumber(number, locale, {
      minFractionDigits: column.minDecimals ?? 0,
      maxFractionDigits: column.decimals ?? 2,
    }),
  );
}

function formatCurrency(value: unknown, column: IGridColumn, locale: string): GridCellDisplay {
  const number: number | null = toNumber(value);
  if (number === null) {
    return text(String(value));
  }
  if (!column.currency) {
    // Without a currency there is no symbol to show; the amount still reads as money.
    return text(formatLocaleNumber(number, locale, { minFractionDigits: 2, maxFractionDigits: 2 }));
  }
  // With `decimals`, a currency shows exactly that many digits, as amounts usually do.
  return text(
    new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: column.currency,
      ...fractionDigits(column, (decimals: number) => decimals),
    }).format(number),
  );
}

function formatPercent(value: unknown, column: IGridColumn, locale: string): GridCellDisplay {
  const number: number | null = toNumber(value);
  if (number === null) {
    return text(String(value));
  }
  return text(new Intl.NumberFormat(locale, { style: 'percent', ...fractionDigits(column, () => 0) }).format(number));
}

function parseCellDate(value: unknown, utc: boolean): Date | null {
  if (!utc || typeof value !== 'string') {
    return parseIsoValue(value);
  }

  const trimmed: string = value.trim();
  const parsed: Date | null = parseIsoValue(trimmed);
  // A date with no time is a calendar day, not an instant: shifting it would show the day before
  // anywhere west of Greenwich, such as in Brazil.
  if (!parsed || DATE_ONLY.test(trimmed) || TIME_ZONE_MARKER.test(trimmed)) {
    // A value that declares its zone has already been parsed as the right instant.
    return parsed;
  }
  // The API sends UTC values without a zone marker, so they were read as local time. Shifting by
  // the offset reads those parts as UTC, the same as the shared layer's UtcDatePipe.
  return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000);
}

function formatDate(value: unknown, column: IGridColumn, locale: string): GridCellDisplay {
  const date: Date | null = parseCellDate(value, column.utc ?? false);
  if (!date) {
    return text(String(value));
  }
  const dateText: string = formatDateText(date, locale);
  return text(column.type === 'datetime' ? `${dateText} ${formatTimeText(date, locale)}` : dateText);
}

function formatBoolean(value: unknown, column: IGridColumn, defaults: GridCellTextDefaults): GridCellDisplay {
  let checked: boolean;
  if (value === true || (typeof value === 'string' && value.toLowerCase() === 'true')) {
    checked = true;
  } else if (value === false || (typeof value === 'string' && value.toLowerCase() === 'false')) {
    checked = false;
  } else {
    return text(String(value));
  }

  const hiddenText: string =
    (checked ? (column.trueText ?? defaults.trueText) : (column.falseText ?? defaults.falseText)) ?? '';
  return { kind: 'boolean', text: hiddenText, translate: hiddenText !== '', checked };
}

function formatEnum(value: unknown, column: IGridColumn): GridCellDisplay {
  const key = String(value);
  const translationKey: string | undefined =
    column.enumValues && Object.prototype.hasOwnProperty.call(column.enumValues, key)
      ? column.enumValues[key]
      : undefined;
  const display: GridCellDisplay =
    translationKey !== undefined ? { kind: 'text', text: translationKey, translate: true } : text(key);

  if (column.type === 'badge') {
    display.kind = 'badge';
    display.intent = column.badgeIntents?.[key] ?? 'neutral';
  }
  return display;
}
