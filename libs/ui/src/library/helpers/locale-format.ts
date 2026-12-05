/**
 * Formatting and parsing of dates and numbers for a given locale, built on the browser's `Intl`.
 *
 * `Intl` knows every locale the browser knows, so nothing here needs Angular's locale data to be
 * registered. That is what lets a field follow the language the application chose rather than the
 * one the operating system is set to.
 */

/** A date part, in the order a locale writes it. */
export type DatePart = 'day' | 'month' | 'year';

/** How a locale writes a short numeric date: the part order and the separator between parts. */
export interface DatePattern {
  /** Parts in the order the locale writes them, e.g. `['day', 'month', 'year']` for `pt-BR`. */
  order: DatePart[];
  /** Text between parts, e.g. `/` or `.`. */
  separator: string;
}

/** Decimal and grouping separators of a locale. */
export interface NumberSeparators {
  /** Decimal separator, e.g. `,` for `pt-BR`. */
  decimal: string;
  /** Grouping separator, e.g. `.` for `pt-BR`. May be a non-breaking space. */
  group: string;
}

/** Options for {@link formatLocaleNumber}. */
export interface LocaleNumberOptions {
  /** Fewest digits after the decimal separator. Defaults to `0`. */
  minFractionDigits?: number;
  /** Most digits after the decimal separator. Defaults to `3`. */
  maxFractionDigits?: number;
  /** Whether to group thousands. Defaults to `true`. */
  grouping?: boolean;
}

/** Regions that start the week on Sunday, for browsers without `Intl.Locale` week info. */
const SUNDAY_FIRST_REGIONS: ReadonlySet<string> = new Set([
  'BR',
  'CA',
  'HK',
  'IL',
  'IN',
  'JP',
  'KR',
  'MX',
  'PH',
  'PT',
  'TW',
  'US',
  'ZA',
]);

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/;

/** Whether `locale` is a tag `Intl` accepts. */
export function isValidLocale(locale: unknown): locale is string {
  if (typeof locale !== 'string' || locale.trim() === '') {
    return false;
  }
  try {
    return Intl.getCanonicalLocales(locale).length > 0;
  } catch {
    return false;
  }
}

/** The order and separator of a short numeric date in `locale`. */
export function getDatePattern(locale: string): DatePattern {
  const parts: Intl.DateTimeFormatPart[] = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(new Date(2001, 10, 22));

  const order: DatePart[] = parts
    .map((part: Intl.DateTimeFormatPart) => part.type)
    .filter((type: string): type is DatePart => type === 'day' || type === 'month' || type === 'year');
  const literal: Intl.DateTimeFormatPart | undefined = parts.find(
    (part: Intl.DateTimeFormatPart) => part.type === 'literal',
  );

  return { order, separator: literal?.value.trim() || '/' };
}

/** A short numeric date in `locale`, e.g. `05/12/2026` in `pt-BR` and `12/05/2026` in `en-US`. */
export function formatDateText(date: Date, locale: string): string {
  // Built from the pattern rather than formatted directly: some locales add marks around the
  // parts (`2026. 12. 05.` in Korean) that the parser would then have to strip again.
  const { order, separator }: DatePattern = getDatePattern(locale);
  const values: Record<DatePart, string> = {
    day: String(date.getDate()).padStart(2, '0'),
    month: String(date.getMonth() + 1).padStart(2, '0'),
    year: String(date.getFullYear()).padStart(4, '0'),
  };
  return order.map((part: DatePart) => values[part]).join(separator);
}

/**
 * Reads a date typed in `locale`'s order. Accepts any non-digit separator, digits only
 * (`05122026`), a two-digit year (read as 20xx), and an ISO date (`2026-12-05`). Returns `null`
 * for empty text and for text that is not a real date.
 */
export function parseDateText(text: string, locale: string): Date | null {
  const trimmed: string = text.trim();
  if (trimmed === '') {
    return null;
  }

  const iso: RegExpMatchArray | null = trimmed.match(ISO_DATE);
  if (iso) {
    return buildDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  }

  const { order }: DatePattern = getDatePattern(locale);
  let pieces: string[] = trimmed.split(/\D+/).filter((piece: string) => piece !== '');

  if (pieces.length === 1 && (pieces[0].length === 8 || pieces[0].length === 6)) {
    const digits: string = pieces[0];
    const yearLength: number = digits.length === 8 ? 4 : 2;
    pieces = [];
    let index = 0;
    for (const part of order) {
      const length: number = part === 'year' ? yearLength : 2;
      pieces.push(digits.slice(index, index + length));
      index += length;
    }
  }

  if (pieces.length !== 3) {
    return null;
  }

  const values: Partial<Record<DatePart, string>> = {};
  order.forEach((part: DatePart, index: number) => (values[part] = pieces[index]));

  const yearText: string = values.year ?? '';
  if (yearText.length !== 2 && yearText.length !== 4) {
    return null;
  }
  const year: number = yearText.length === 2 ? 2000 + Number(yearText) : Number(yearText);

  return buildDate(year, Number(values.month), Number(values.day));
}

/** Whether `locale` shows the time on a 12-hour clock. */
export function uses12HourClock(locale: string): boolean {
  const hourCycle: string | undefined = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions()
    .hourCycle;
  return hourCycle === 'h11' || hourCycle === 'h12';
}

/** A time of day in `locale`, e.g. `14:30` in `pt-BR` and `02:30 PM` in `en-US`. */
export function formatTimeText(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date);
}

/**
 * Reads a typed time: `14:30`, `1430`, `9`, `2:30 pm`, `2:30 p.m.`. Returns the hours (0-23) and
 * minutes, or `null` for empty or invalid text.
 */
export function parseTimeText(text: string): { hours: number; minutes: number } | null {
  const match: RegExpMatchArray | null = text
    .trim()
    .toLowerCase()
    .replace(/[\u00a0\u202f]/g, ' ')
    .match(/^(\d{1,2})(?:[:.h]?(\d{2}))?\s*(?:([ap])\.?\s*m?\.?)?$/);
  if (!match) {
    return null;
  }

  let hours = Number(match[1]);
  const minutes: number = match[2] ? Number(match[2]) : 0;
  const meridiem: string | undefined = match[3];

  if (minutes > 59) {
    return null;
  }
  if (meridiem) {
    if (hours < 1 || hours > 12) {
      return null;
    }
    hours = (hours % 12) + (meridiem === 'p' ? 12 : 0);
  } else if (hours > 23) {
    return null;
  }

  return { hours, minutes };
}

/** A date written the way the API and the native date input write it: `yyyy-MM-dd`. */
export function toIsoDate(date: Date): string {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

/** A local date and time written the way the native `datetime-local` input writes it: `yyyy-MM-ddTHH:mm`. */
export function toIsoDateTime(date: Date): string {
  return `${toIsoDate(date)}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/**
 * Reads a value a form control may hold: a `Date`, `yyyy-MM-dd`, `yyyy-MM-ddTHH:mm[:ss]`, or any
 * other string `Date` can parse. A date or date-time with no zone is read as local time, as the
 * native inputs do. Returns `null` for empty or invalid values.
 */
export function parseIsoValue(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
  }
  if (typeof value !== 'string') {
    return null;
  }

  const date: RegExpMatchArray | null = value.match(ISO_DATE);
  if (date) {
    return buildDate(Number(date[1]), Number(date[2]), Number(date[3]));
  }
  const dateTime: RegExpMatchArray | null = value.match(ISO_DATE_TIME);
  if (dateTime) {
    const result: Date | null = buildDate(Number(dateTime[1]), Number(dateTime[2]), Number(dateTime[3]));
    result?.setHours(Number(dateTime[4]), Number(dateTime[5]), Number(dateTime[6] ?? 0), 0);
    return result;
  }

  const parsed: Date = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** The first day of the week in `locale`, as `Date.getDay()` numbers it: `0` is Sunday. */
export function getFirstDayOfWeek(locale: string): number {
  try {
    const intlLocale: Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    } = new Intl.Locale(locale);
    const firstDay: number | undefined = intlLocale.getWeekInfo?.().firstDay ?? intlLocale.weekInfo?.firstDay;
    if (firstDay !== undefined) {
      // Intl numbers the days 1 (Monday) to 7 (Sunday).
      return firstDay % 7;
    }
    const region: string | undefined = intlLocale.maximize().region;
    return region && SUNDAY_FIRST_REGIONS.has(region) ? 0 : 1;
  } catch {
    return 0;
  }
}

/** The decimal and grouping separators of `locale`. */
export function getNumberSeparators(locale: string): NumberSeparators {
  const parts: Intl.NumberFormatPart[] = new Intl.NumberFormat(locale).formatToParts(12345.6);
  return {
    decimal: parts.find((part: Intl.NumberFormatPart) => part.type === 'decimal')?.value ?? '.',
    group: parts.find((part: Intl.NumberFormatPart) => part.type === 'group')?.value ?? ',',
  };
}

/** A number in `locale`, e.g. `1.234,5` in `pt-BR`. */
export function formatLocaleNumber(value: number, locale: string, options: LocaleNumberOptions = {}): string {
  const minimumFractionDigits: number = options.minFractionDigits ?? 0;
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits,
    maximumFractionDigits: Math.max(options.maxFractionDigits ?? 3, minimumFractionDigits),
    useGrouping: options.grouping ?? true,
  }).format(value);
}

/**
 * Reads a number typed in `locale`. Spaces are ignored. Grouping separators are accepted only
 * between groups of three digits, so `1.5` in `pt-BR` is not a number rather than 15. The decimal
 * separator is the locale's. Returns `null` for empty text and `NaN` for text that is not a number.
 */
export function parseLocaleNumber(text: string, locale: string): number | null {
  const { decimal, group }: NumberSeparators = getNumberSeparators(locale);
  let normalized: string = text.replace(/[\s\u00a0\u202f]/g, '');
  if (normalized === '') {
    return null;
  }

  if (group.trim() !== '' && normalized.includes(group)) {
    // A grouping separator must sit between groups of three digits. Without this check `1.5` in
    // `pt-BR`, where `.` groups thousands, would silently read as 15.
    const integerPart: string = normalized.split(decimal)[0].replace(/^[-\u2212]/, '');
    const groups: string[] = integerPart.split(group);
    const isGrouped: boolean =
      /^\d{1,3}$/.test(groups[0]) && groups.slice(1).every((piece: string) => /^\d{3}$/.test(piece));
    if (!isGrouped) {
      return Number.NaN;
    }
    normalized = normalized.split(group).join('');
  }
  if (decimal !== '.') {
    if (normalized.includes('.')) {
      return Number.NaN;
    }
    normalized = normalized.replace(decimal, '.');
  }
  // Unicode minus, which some locales format with.
  normalized = normalized.replace(/^\u2212/, '-');

  return /^-?(\d+\.?\d*|\.\d+)$/.test(normalized) ? Number(normalized) : Number.NaN;
}

/**
 * Reads an Angular `DecimalPipe` digits string, `{minInt}.{minFrac}-{maxFrac}`, into fraction-digit
 * limits. Returns `undefined` when `digitsInfo` is empty or malformed.
 */
export function parseDigitsInfo(
  digitsInfo: string | undefined,
): { minFractionDigits: number; maxFractionDigits: number } | undefined {
  const match: RegExpMatchArray | null | undefined = digitsInfo?.match(/^(\d+)?\.(\d+)?(?:-(\d+))?$/);
  if (!match) {
    return undefined;
  }
  const minFractionDigits: number = match[2] !== undefined ? Number(match[2]) : 0;
  const maxFractionDigits: number = match[3] !== undefined ? Number(match[3]) : Math.max(minFractionDigits, 3);
  return { minFractionDigits, maxFractionDigits: Math.max(minFractionDigits, maxFractionDigits) };
}

function buildDate(year: number, month: number, day: number): Date | null {
  if (!Number.isInteger(year) || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const date: Date = new Date(year, month - 1, day);
  // Years 0-99 map to 1900-1999 in the constructor; set it again to keep the year typed.
  date.setFullYear(year);
  // new Date(2026, 1, 31) rolls over to March; a date that rolled over was not a real date.
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date;
}
