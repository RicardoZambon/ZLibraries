import {
  formatDateText,
  formatLocaleNumber,
  formatTimeText,
  getDatePattern,
  getFirstDayOfWeek,
  getNumberSeparators,
  isValidLocale,
  parseDateText,
  parseDigitsInfo,
  parseIsoValue,
  parseLocaleNumber,
  parseTimeText,
  toIsoDate,
  toIsoDateTime,
  uses12HourClock,
} from './locale-format';

describe('locale-format', () => {
  describe('isValidLocale', () => {
    it('accepts a locale tag and rejects anything else', () => {
      expect(isValidLocale('pt-BR')).toBe(true);
      expect(isValidLocale('en')).toBe(true);
      expect(isValidLocale('not a locale')).toBe(false);
      expect(isValidLocale('')).toBe(false);
      expect(isValidLocale(undefined)).toBe(false);
      expect(isValidLocale(42)).toBe(false);
    });
  });

  describe('getDatePattern', () => {
    it('reads the part order and separator of each locale', () => {
      expect(getDatePattern('en-US')).toEqual({ order: ['month', 'day', 'year'], separator: '/' });
      expect(getDatePattern('pt-BR')).toEqual({ order: ['day', 'month', 'year'], separator: '/' });
      expect(getDatePattern('de-DE')).toEqual({ order: ['day', 'month', 'year'], separator: '.' });
    });
  });

  describe('formatDateText', () => {
    const date: Date = new Date(2026, 11, 5);

    it('writes a short numeric date in the locale order', () => {
      expect(formatDateText(date, 'en-US')).toBe('12/05/2026');
      expect(formatDateText(date, 'pt-BR')).toBe('05/12/2026');
      expect(formatDateText(date, 'de-DE')).toBe('05.12.2026');
    });
  });

  describe('parseDateText', () => {
    it('reads a date in the locale order', () => {
      expect(parseDateText('05/12/2026', 'pt-BR')).toEqual(new Date(2026, 11, 5));
      expect(parseDateText('12/05/2026', 'en-US')).toEqual(new Date(2026, 11, 5));
      expect(parseDateText('05.12.2026', 'de-DE')).toEqual(new Date(2026, 11, 5));
    });

    it('accepts any separator and single digits', () => {
      expect(parseDateText('5-12-2026', 'pt-BR')).toEqual(new Date(2026, 11, 5));
      expect(parseDateText(' 5 12 2026 ', 'pt-BR')).toEqual(new Date(2026, 11, 5));
    });

    it('accepts digits only, with a four- or two-digit year', () => {
      expect(parseDateText('05122026', 'pt-BR')).toEqual(new Date(2026, 11, 5));
      expect(parseDateText('12052026', 'en-US')).toEqual(new Date(2026, 11, 5));
      expect(parseDateText('051226', 'pt-BR')).toEqual(new Date(2026, 11, 5));
    });

    it('reads a two-digit year as 20xx', () => {
      expect(parseDateText('05/12/26', 'pt-BR')).toEqual(new Date(2026, 11, 5));
    });

    it('accepts an ISO date in any locale', () => {
      expect(parseDateText('2026-12-05', 'en-US')).toEqual(new Date(2026, 11, 5));
      expect(parseDateText('2026-12-05', 'pt-BR')).toEqual(new Date(2026, 11, 5));
    });

    it('returns null for empty text and for dates that do not exist', () => {
      expect(parseDateText('', 'pt-BR')).toBeNull();
      expect(parseDateText('   ', 'pt-BR')).toBeNull();
      expect(parseDateText('31/02/2026', 'pt-BR')).toBeNull();
      expect(parseDateText('13/13/2026', 'pt-BR')).toBeNull();
      expect(parseDateText('05/12', 'pt-BR')).toBeNull();
      expect(parseDateText('05/12/202', 'pt-BR')).toBeNull();
      expect(parseDateText('abc', 'pt-BR')).toBeNull();
    });

    it('keeps 29 February only in a leap year', () => {
      expect(parseDateText('29/02/2028', 'pt-BR')).toEqual(new Date(2028, 1, 29));
      expect(parseDateText('29/02/2026', 'pt-BR')).toBeNull();
    });
  });

  describe('time', () => {
    const afternoon: Date = new Date(2026, 11, 5, 14, 30);

    it('knows which locales use a 12-hour clock', () => {
      expect(uses12HourClock('en-US')).toBe(true);
      expect(uses12HourClock('pt-BR')).toBe(false);
    });

    it('writes the time in the locale', () => {
      expect(formatTimeText(afternoon, 'pt-BR')).toBe('14:30');
      expect(formatTimeText(afternoon, 'en-US')).toMatch(/^02:30\sPM$/);
    });

    it('reads 24-hour times in several shapes', () => {
      expect(parseTimeText('14:30')).toEqual({ hours: 14, minutes: 30 });
      expect(parseTimeText('1430')).toEqual({ hours: 14, minutes: 30 });
      expect(parseTimeText('14h30')).toEqual({ hours: 14, minutes: 30 });
      expect(parseTimeText('9')).toEqual({ hours: 9, minutes: 0 });
    });

    it('reads am and pm', () => {
      expect(parseTimeText('2:30 pm')).toEqual({ hours: 14, minutes: 30 });
      expect(parseTimeText('2:30 P.M.')).toEqual({ hours: 14, minutes: 30 });
      expect(parseTimeText('12:15 am')).toEqual({ hours: 0, minutes: 15 });
      expect(parseTimeText('12:00 PM')).toEqual({ hours: 12, minutes: 0 });
      expect(parseTimeText('02:30 PM')).toEqual({ hours: 14, minutes: 30 });
    });

    it('rejects times that do not exist', () => {
      expect(parseTimeText('')).toBeNull();
      expect(parseTimeText('24:00')).toBeNull();
      expect(parseTimeText('12:60')).toBeNull();
      expect(parseTimeText('13:00 pm')).toBeNull();
      expect(parseTimeText('noon')).toBeNull();
    });
  });

  describe('ISO values', () => {
    it('writes the native input shapes', () => {
      expect(toIsoDate(new Date(2026, 11, 5, 14, 30))).toBe('2026-12-05');
      expect(toIsoDateTime(new Date(2026, 11, 5, 9, 5))).toBe('2026-12-05T09:05');
    });

    it('reads a date and a date-time as local time', () => {
      expect(parseIsoValue('2026-12-05')).toEqual(new Date(2026, 11, 5));
      expect(parseIsoValue('2026-12-05T14:30')).toEqual(new Date(2026, 11, 5, 14, 30));
      expect(parseIsoValue('2026-12-05 14:30:15')).toEqual(new Date(2026, 11, 5, 14, 30, 15));
    });

    it('copies a Date and rejects empty or invalid values', () => {
      const date: Date = new Date(2026, 11, 5);
      const copy: Date | null = parseIsoValue(date);
      expect(copy).toEqual(date);
      expect(copy).not.toBe(date);

      expect(parseIsoValue(null)).toBeNull();
      expect(parseIsoValue(undefined)).toBeNull();
      expect(parseIsoValue('')).toBeNull();
      expect(parseIsoValue('2026-02-31')).toBeNull();
      expect(parseIsoValue('not a date')).toBeNull();
      expect(parseIsoValue(new Date(Number.NaN))).toBeNull();
      expect(parseIsoValue(42)).toBeNull();
    });
  });

  describe('getFirstDayOfWeek', () => {
    it('starts the week on Sunday in the US and Brazil and on Monday in Germany', () => {
      expect(getFirstDayOfWeek('en-US')).toBe(0);
      expect(getFirstDayOfWeek('pt-BR')).toBe(0);
      expect(getFirstDayOfWeek('de-DE')).toBe(1);
    });
  });

  describe('numbers', () => {
    it('reads the separators of each locale', () => {
      expect(getNumberSeparators('en-US')).toEqual({ decimal: '.', group: ',' });
      expect(getNumberSeparators('pt-BR')).toEqual({ decimal: ',', group: '.' });
    });

    it('formats with the locale separators', () => {
      expect(formatLocaleNumber(1234.5, 'pt-BR')).toBe('1.234,5');
      expect(formatLocaleNumber(1234.5, 'en-US')).toBe('1,234.5');
      expect(formatLocaleNumber(1234.5, 'pt-BR', { grouping: false })).toBe('1234,5');
      expect(formatLocaleNumber(10, 'pt-BR', { minFractionDigits: 2 })).toBe('10,00');
      expect(formatLocaleNumber(1.23456, 'en-US', { maxFractionDigits: 2 })).toBe('1.23');
    });

    it('reads numbers typed in pt-BR', () => {
      expect(parseLocaleNumber('1.234,5', 'pt-BR')).toBe(1234.5);
      expect(parseLocaleNumber('1234,56', 'pt-BR')).toBe(1234.56);
      expect(parseLocaleNumber('1.234.567', 'pt-BR')).toBe(1234567);
      expect(parseLocaleNumber('-12,5', 'pt-BR')).toBe(-12.5);
      expect(parseLocaleNumber(',5', 'pt-BR')).toBe(0.5);
      expect(parseLocaleNumber(' 42 ', 'pt-BR')).toBe(42);
    });

    it('reads numbers typed in en-US', () => {
      expect(parseLocaleNumber('1,234.5', 'en-US')).toBe(1234.5);
      expect(parseLocaleNumber('1234.56', 'en-US')).toBe(1234.56);
    });

    it('does not take "." as the decimal separator in pt-BR', () => {
      expect(parseLocaleNumber('1.5', 'pt-BR')).toBeNaN();
      expect(parseLocaleNumber('12.50', 'pt-BR')).toBeNaN();
      expect(parseLocaleNumber('1,5', 'en-US')).toBeNaN();
    });

    it('returns null for empty text and NaN for text that is not a number', () => {
      expect(parseLocaleNumber('', 'pt-BR')).toBeNull();
      expect(parseLocaleNumber('   ', 'pt-BR')).toBeNull();
      expect(parseLocaleNumber('abc', 'pt-BR')).toBeNaN();
      expect(parseLocaleNumber('1,2,3', 'pt-BR')).toBeNaN();
      expect(parseLocaleNumber('-', 'pt-BR')).toBeNaN();
      expect(parseLocaleNumber('12a', 'en-US')).toBeNaN();
    });
  });

  describe('parseDigitsInfo', () => {
    it('reads the fraction digits of a DecimalPipe string', () => {
      expect(parseDigitsInfo('1.2-2')).toEqual({ minFractionDigits: 2, maxFractionDigits: 2 });
      expect(parseDigitsInfo('1.0-3')).toEqual({ minFractionDigits: 0, maxFractionDigits: 3 });
      expect(parseDigitsInfo('.1')).toEqual({ minFractionDigits: 1, maxFractionDigits: 3 });
      expect(parseDigitsInfo('1.5')).toEqual({ minFractionDigits: 5, maxFractionDigits: 5 });
    });

    it('returns undefined for an empty or malformed string', () => {
      expect(parseDigitsInfo(undefined)).toBeUndefined();
      expect(parseDigitsInfo('')).toBeUndefined();
      expect(parseDigitsInfo('dd/MM/yyyy')).toBeUndefined();
    });
  });
});
