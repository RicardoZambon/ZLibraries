import { IGridColumn } from '../models';
import { formatGridCellValue, getGridColumnAlign, GridCellDisplay, isNumericGridColumn } from './grid-cell-format';
import { formatDateText, formatTimeText } from './locale-format';

/** Intl puts non-breaking and narrow spaces in currencies and times; compare them as plain spaces. */
function plain(text: string): string {
  return text.replace(/\s/g, ' ');
}

function cellText(value: unknown, column: Partial<IGridColumn>, locale: string): string {
  return plain(formatGridCellValue(value, { field: 'value', headerName: 'Value', ...column }, locale).text);
}

function cell(value: unknown, column: Partial<IGridColumn>, locale = 'en-US'): GridCellDisplay {
  return formatGridCellValue(value, { field: 'value', headerName: 'Value', ...column }, locale);
}

describe('formatGridCellValue', () => {
  describe('without a type', () => {
    it('shows the value as it is', () => {
      expect(cellText(1234.5, {}, 'pt-BR')).toBe('1234.5');
      expect(cellText('2026-12-05T14:30:00', {}, 'pt-BR')).toBe('2026-12-05T14:30:00');
      expect(cell(true, {}).kind).toBe('text');
    });
  });

  describe('empty values', () => {
    it.each([null, undefined, ''])('gives an empty cell for %p in every type', (value: unknown) => {
      for (const type of ['text', 'number', 'currency', 'percent', 'date', 'datetime', 'boolean', 'enum', 'badge']) {
        const display: GridCellDisplay = cell(value, { type: type as IGridColumn['type'], currency: 'BRL' });
        expect(display.text).toBe('');
        expect(display.kind).toBe('text');
      }
    });
  });

  describe('number', () => {
    it('groups digits and uses the decimal separator of the locale', () => {
      expect(cellText(1234.5, { type: 'number' }, 'pt-BR')).toBe('1.234,5');
      expect(cellText(1234.5, { type: 'number' }, 'en-US')).toBe('1,234.5');
    });

    it('shows up to 2 decimals unless decimals says otherwise', () => {
      expect(cellText(1.23456, { type: 'number' }, 'en-US')).toBe('1.23');
      expect(cellText(1.23456, { type: 'number', decimals: 4 }, 'en-US')).toBe('1.2346');
      expect(cellText(1234.5, { type: 'number', decimals: 0 }, 'pt-BR')).toBe('1.235');
    });

    it('pads to minDecimals', () => {
      expect(cellText(1234.5, { type: 'number', minDecimals: 2 }, 'pt-BR')).toBe('1.234,50');
    });

    it('reads a numeric string', () => {
      expect(cellText('1234.5', { type: 'number' }, 'pt-BR')).toBe('1.234,5');
    });

    it('falls back to the raw text for a value that is not a number', () => {
      expect(cellText('abc', { type: 'number' }, 'pt-BR')).toBe('abc');
    });
  });

  describe('currency', () => {
    it('formats an amount in the currency, in the locale', () => {
      expect(cellText(1234.5, { type: 'currency', currency: 'BRL' }, 'pt-BR')).toBe('R$ 1.234,50');
      expect(cellText(1234.5, { type: 'currency', currency: 'BRL' }, 'en-US')).toBe('R$1,234.50');
      expect(cellText(1234.5, { type: 'currency', currency: 'USD' }, 'en-US')).toBe('$1,234.50');
    });

    it('shows exactly decimals digits when set', () => {
      expect(cellText(1234.5, { type: 'currency', currency: 'BRL', decimals: 0 }, 'pt-BR')).toBe('R$ 1.235');
    });

    it('shows a plain amount with two decimals when the column names no currency', () => {
      expect(cellText(1234.5, { type: 'currency' }, 'pt-BR')).toBe('1.234,50');
    });

    it('falls back to the raw text for an unknown currency code or a non-number', () => {
      expect(cellText(10, { type: 'currency', currency: 'NOT-A-CODE' }, 'pt-BR')).toBe('10');
      expect(cellText('abc', { type: 'currency', currency: 'BRL' }, 'pt-BR')).toBe('abc');
    });
  });

  describe('percent', () => {
    it('reads the value as a ratio', () => {
      expect(cellText(0.15, { type: 'percent' }, 'pt-BR')).toBe('15%');
      expect(cellText(0.15, { type: 'percent' }, 'en-US')).toBe('15%');
    });

    it('shows decimals when set', () => {
      expect(cellText(0.1234, { type: 'percent', decimals: 1 }, 'pt-BR')).toBe('12,3%');
      expect(cellText(0.1234, { type: 'percent', decimals: 1 }, 'en-US')).toBe('12.3%');
    });
  });

  describe('date and datetime', () => {
    it('shows a date in the order of the locale', () => {
      expect(cellText('2026-12-05', { type: 'date' }, 'pt-BR')).toBe('05/12/2026');
      expect(cellText('2026-12-05', { type: 'date' }, 'en-US')).toBe('12/05/2026');
    });

    it('shows a date and a time for datetime', () => {
      expect(cellText('2026-12-05T14:30:00', { type: 'datetime' }, 'pt-BR')).toBe('05/12/2026 14:30');
      expect(cellText('2026-12-05T14:30:00', { type: 'datetime' }, 'en-US')).toBe('12/05/2026 02:30 PM');
    });

    it('reads a utc value without a zone marker as UTC', () => {
      const instant: Date = new Date(Date.UTC(2026, 11, 5, 14, 30));
      for (const locale of ['pt-BR', 'en-US']) {
        const expected: string = plain(`${formatDateText(instant, locale)} ${formatTimeText(instant, locale)}`);
        expect(cellText('2026-12-05T14:30:00', { type: 'datetime', utc: true }, locale)).toBe(expected);
        // A value that names its zone is read as it is.
        expect(cellText('2026-12-05T14:30:00Z', { type: 'datetime', utc: true }, locale)).toBe(expected);
      }
    });

    it('keeps a date-only value on its day in a utc column, west of Greenwich too', () => {
      // Brazil is three hours behind UTC. Changing process.env.TZ at run time does not reach a
      // process that started in another zone, as CI does in UTC, so the offset is mocked instead:
      // the shift reads it, and the test then holds in every zone.
      const offset: jest.SpyInstance = jest.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(180);
      try {
        expect(cellText('2026-12-05', { type: 'date', utc: true }, 'pt-BR')).toBe('05/12/2026');
        // A value with a time is still shifted, three hours back: 02:00 becomes 23:00 the day before.
        expect(cellText('2026-12-05T02:00:00', { type: 'date', utc: true }, 'pt-BR')).toBe('04/12/2026');
      } finally {
        offset.mockRestore();
      }
    });

    it('falls back to the raw text for a value that is not a date', () => {
      expect(cellText('not a date', { type: 'date' }, 'pt-BR')).toBe('not a date');
      expect(cellText('not a date', { type: 'datetime', utc: true }, 'en-US')).toBe('not a date');
    });
  });

  describe('boolean', () => {
    const column: Partial<IGridColumn> = { type: 'boolean', trueText: 'Paid-Yes', falseText: 'Paid-No' };

    it('checks a true value and gives the trueText key for screen readers', () => {
      expect(cell(true, column)).toEqual({ kind: 'boolean', text: 'Paid-Yes', translate: true, checked: true });
      expect(cell('true', column).checked).toBe(true);
    });

    it('leaves a false value unchecked, with the falseText key', () => {
      expect(cell(false, column)).toEqual({ kind: 'boolean', text: 'Paid-No', translate: true, checked: false });
    });

    it('uses the grid defaults when the column names no texts, and the column texts when it does', () => {
      const defaults = { trueText: 'Grid-Yes', falseText: 'Grid-No' };
      const bare: IGridColumn = { field: 'value', headerName: 'Value', type: 'boolean' };
      expect(formatGridCellValue(true, bare, 'en-US', defaults).text).toBe('Grid-Yes');
      expect(formatGridCellValue(false, bare, 'en-US', defaults).text).toBe('Grid-No');
      expect(formatGridCellValue(true, { ...bare, trueText: 'Paid-Yes' }, 'en-US', defaults).text).toBe('Paid-Yes');
    });

    it('gives no hidden text when neither the column nor the defaults name one', () => {
      expect(cell(true, { type: 'boolean' })).toEqual({ kind: 'boolean', text: '', translate: false, checked: true });
    });

    it('falls back to the raw text for a value that is not a boolean', () => {
      expect(cell('maybe', column)).toEqual({ kind: 'text', text: 'maybe', translate: false });
    });
  });

  describe('enum and badge', () => {
    const enumValues: Record<number, string> = { 1: 'Status-Open', 2: 'Status-Paid' };

    it('gives the translation key of the value', () => {
      expect(cell(2, { type: 'enum', enumValues })).toEqual({ kind: 'text', text: 'Status-Paid', translate: true });
    });

    it('falls back to the raw value when it has no key', () => {
      expect(cell(9, { type: 'enum', enumValues })).toEqual({ kind: 'text', text: '9', translate: false });
    });

    it('gives a badge the same text, with its intent', () => {
      expect(cell(2, { type: 'badge', enumValues, badgeIntents: { 2: 'success' } })).toEqual({
        kind: 'badge',
        text: 'Status-Paid',
        translate: true,
        intent: 'success',
      });
    });

    it('makes a badge neutral when its value has no intent', () => {
      expect(cell(1, { type: 'badge', enumValues, badgeIntents: { 2: 'success' } }).intent).toBe('neutral');
      expect(cell(9, { type: 'badge', enumValues }).intent).toBe('neutral');
    });
  });
});

describe('getGridColumnAlign', () => {
  const column = (partial: Partial<IGridColumn>): IGridColumn => ({ field: 'value', headerName: 'Value', ...partial });

  it('aligns numbers to the end, booleans to the centre and the rest to the start', () => {
    expect(getGridColumnAlign(column({ type: 'number' }))).toBe('end');
    expect(getGridColumnAlign(column({ type: 'currency' }))).toBe('end');
    expect(getGridColumnAlign(column({ type: 'percent' }))).toBe('end');
    expect(getGridColumnAlign(column({ type: 'boolean' }))).toBe('center');
    expect(getGridColumnAlign(column({ type: 'date' }))).toBe('start');
    expect(getGridColumnAlign(column({}))).toBe('start');
  });

  it('keeps the alignment the column sets', () => {
    expect(getGridColumnAlign(column({ type: 'number', align: 'start' }))).toBe('start');
  });

  it('marks number, currency and percent columns as numeric', () => {
    expect(isNumericGridColumn(column({ type: 'currency' }))).toBe(true);
    expect(isNumericGridColumn(column({ type: 'badge' }))).toBe(false);
  });
});
