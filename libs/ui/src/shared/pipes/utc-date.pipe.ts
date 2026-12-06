import { Pipe, PipeTransform } from '@angular/core';

/**
 * Reads a date the API sent in UTC without a timezone marker and returns it as the right instant.
 * Values that already carry `Z` or an offset are kept as they are. A date with no time, such as
 * `2026-12-05`, is a calendar day and comes back as local midnight of that day. Empty or invalid
 * values give `null`. Chain it before `date`, e.g. `{{ value | utcDate | date }}`.
 */
@Pipe({
  name: 'utcDate',
})
export class UtcDatePipe implements PipeTransform {
  private static readonly timeZoneMarker: RegExp = /(?:Z|[+-]\d{2}:?\d{2})$/i;
  private static readonly dateOnly: RegExp = /^(\d{4})-(\d{2})-(\d{2})$/;

  transform(value?: Date | string): Date | null {
    if (!value) {
      return null;
    }

    // A calendar day, not an instant. The browser reads it as UTC midnight, which the `date` pipe
    // would show as the day before anywhere west of Greenwich, such as in Brazil.
    const day: RegExpExecArray | null = typeof value === 'string' ? UtcDatePipe.dateOnly.exec(value.trim()) : null;
    if (day) {
      const [, year, month, date] = day.map(Number);
      const localDay: Date = new Date(year, month - 1, date);
      return localDay.getMonth() === month - 1 ? localDay : null;
    }

    const newDate: Date = new Date(value);
    if (Number.isNaN(newDate.getTime())) {
      return null;
    }

    // A value that declares its zone has already been parsed as the right instant.
    if (typeof value === 'string' && UtcDatePipe.timeZoneMarker.test(value.trim())) {
      return newDate;
    }

    // The API serializes UTC values without a timezone marker, so Date parses them as local time.
    // Shifting by the offset re-reads those parts as UTC, which keeps both the time and the day
    // correct on either side of Greenwich.
    return new Date(newDate.getTime() - newDate.getTimezoneOffset() * 60000);
  }
}
