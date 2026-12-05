import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  InputSignal,
  linkedSignal,
  output,
  OutputEmitterRef,
  Signal,
  viewChild,
  WritableSignal,
} from '@angular/core';
import { getFirstDayOfWeek, parseIsoValue } from '../../helpers/locale-format';
import { LocaleService } from '../../services/locale.service';

/** One day cell of the month grid. */
interface CalendarDay {
  date: Date;
  key: string;
  label: string;
  fullLabel: string;
  isOutsideMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  isActive: boolean;
  isDisabled: boolean;
}

/** One weekday column heading. */
interface CalendarWeekday {
  short: string;
  long: string;
}

/**
 * A month calendar for picking a day.
 *
 * Month names, weekday names, the first day of the week and every label come from `Intl` in the
 * application's language (see `LocaleService`), so the calendar needs no translation keys.
 *
 * `lib-date-input` opens it in a popup. It can also sit inline on a page.
 *
 * Keyboard: the arrow keys move by day and week, Home and End go to the start and end of the week,
 * Page Up and Page Down change the month (with Shift, the year), Enter or Space picks the day, and
 * Escape emits `cancelled`.
 */
@Component({
  selector: 'lib-calendar',
  templateUrl: './calendar.component.html',
  styleUrls: ['./calendar.component.scss'],
  host: {
    class: 'lib-calendar',
  },
})
export class CalendarComponent {
  //#region Inputs and outputs
  /** The chosen day: a `Date` or a `yyyy-MM-dd` string. Defaults to none. */
  public readonly selected: InputSignal<Date | string | null | undefined> = input<Date | string | null>();
  /** Earliest day that can be picked: a `Date` or a `yyyy-MM-dd` string. Defaults to no limit. */
  public readonly min: InputSignal<Date | string | null | undefined> = input<Date | string | null>();
  /** Latest day that can be picked: a `Date` or a `yyyy-MM-dd` string. Defaults to no limit. */
  public readonly max: InputSignal<Date | string | null | undefined> = input<Date | string | null>();
  /** Locale to show the calendar in. Defaults to the application's language. */
  public readonly locale: InputSignal<string | undefined> = input<string>();

  /** Emits the day the user picked, at midnight local time. */
  public readonly dateSelected: OutputEmitterRef<Date> = output<Date>();
  /** Emits when the user presses Escape. */
  public readonly cancelled: OutputEmitterRef<void> = output<void>();
  //#endregion

  //#region Variables
  private readonly injector: Injector = inject(Injector);
  private readonly localeService: LocaleService = inject(LocaleService);
  private readonly grid: Signal<ElementRef<HTMLElement> | undefined> = viewChild<ElementRef<HTMLElement>>('grid');
  //#endregion

  //#region Properties
  protected readonly currentLocale: Signal<string> = computed(() => this.locale() || this.localeService.locale());

  protected readonly selectedDate: Signal<Date | null> = computed(() => startOfDay(parseIsoValue(this.selected())));
  protected readonly minDate: Signal<Date | null> = computed(() => startOfDay(parseIsoValue(this.min())));
  protected readonly maxDate: Signal<Date | null> = computed(() => startOfDay(parseIsoValue(this.max())));

  /** The day that holds keyboard focus. Starts at the chosen day, else today, kept within the limits. */
  protected readonly activeDate: WritableSignal<Date> = linkedSignal(() => this.clamp(this.selectedDate() ?? today()));

  protected readonly monthLabel: Signal<string> = computed(() => this.monthName(this.activeDate()));
  protected readonly previousMonthLabel: Signal<string> = computed(() => this.monthName(this.monthStart(-1)));
  protected readonly nextMonthLabel: Signal<string> = computed(() => this.monthName(this.monthStart(1)));

  protected readonly todayLabel: Signal<string> = computed(() => {
    const text: string = new Intl.RelativeTimeFormat(this.currentLocale(), { numeric: 'auto' }).format(0, 'day');
    return text.charAt(0).toLocaleUpperCase(this.currentLocale()) + text.slice(1);
  });

  protected readonly isTodayDisabled: Signal<boolean> = computed(() => this.isDisabled(today()));
  protected readonly isPreviousDisabled: Signal<boolean> = computed(() => {
    const min: Date | null = this.minDate();
    return !!min && endOfMonth(this.monthStart(-1)) < min;
  });
  protected readonly isNextDisabled: Signal<boolean> = computed(() => {
    const max: Date | null = this.maxDate();
    return !!max && this.monthStart(1) > max;
  });

  protected readonly weekdays: Signal<CalendarWeekday[]> = computed(() => {
    const locale: string = this.currentLocale();
    const firstDay: number = getFirstDayOfWeek(locale);
    const short: Intl.DateTimeFormat = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
    const long: Intl.DateTimeFormat = new Intl.DateTimeFormat(locale, { weekday: 'long' });
    // 4 January 1970 was a Sunday.
    return Array.from({ length: 7 }, (_: unknown, index: number) => {
      const day: Date = new Date(1970, 0, 4 + ((firstDay + index) % 7));
      return { short: short.format(day), long: long.format(day) };
    });
  });

  protected readonly weeks: Signal<CalendarDay[][]> = computed(() => {
    const locale: string = this.currentLocale();
    const active: Date = this.activeDate();
    const selected: Date | null = this.selectedDate();
    const now: Date = today();
    const firstDay: number = getFirstDayOfWeek(locale);
    const fullFormat: Intl.DateTimeFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'full' });

    const offset: number = (new Date(active.getFullYear(), active.getMonth(), 1).getDay() - firstDay + 7) % 7;

    const weeks: CalendarDay[][] = [];
    for (let week = 0; week < 6; week++) {
      const days: CalendarDay[] = [];
      for (let weekday = 0; weekday < 7; weekday++) {
        const date: Date = new Date(active.getFullYear(), active.getMonth(), 1 - offset + week * 7 + weekday);
        days.push({
          date,
          key: date.toDateString(),
          label: String(date.getDate()),
          fullLabel: fullFormat.format(date),
          isOutsideMonth: date.getMonth() !== active.getMonth(),
          isToday: isSameDay(date, now),
          isSelected: !!selected && isSameDay(date, selected),
          isActive: isSameDay(date, active),
          isDisabled: this.isDisabled(date),
        });
      }
      weeks.push(days);
    }
    return weeks;
  });
  //#endregion

  //#region Event handlers
  protected onDayClick(day: CalendarDay): void {
    if (!day.isDisabled) {
      this.activeDate.set(day.date);
      this.dateSelected.emit(day.date);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    const active: Date = this.activeDate();
    const weekdayIndex: number = (active.getDay() - getFirstDayOfWeek(this.currentLocale()) + 7) % 7;
    let next: Date | undefined;

    switch (event.key) {
      case 'ArrowLeft':
        next = addDays(active, -1);
        break;
      case 'ArrowRight':
        next = addDays(active, 1);
        break;
      case 'ArrowUp':
        next = addDays(active, -7);
        break;
      case 'ArrowDown':
        next = addDays(active, 7);
        break;
      case 'Home':
        next = addDays(active, -weekdayIndex);
        break;
      case 'End':
        next = addDays(active, 6 - weekdayIndex);
        break;
      case 'PageUp':
        next = addMonthsKeepingDay(active, event.shiftKey ? -12 : -1);
        break;
      case 'PageDown':
        next = addMonthsKeepingDay(active, event.shiftKey ? 12 : 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (!this.isDisabled(active)) {
          this.dateSelected.emit(active);
        }
        return;
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        this.cancelled.emit();
        return;
      default:
        return;
    }

    event.preventDefault();
    this.activeDate.set(this.clamp(next));
    this.focusActiveDay();
  }

  protected onPreviousMonth(): void {
    this.activeDate.set(this.clamp(addMonthsKeepingDay(this.activeDate(), -1)));
  }

  protected onNextMonth(): void {
    this.activeDate.set(this.clamp(addMonthsKeepingDay(this.activeDate(), 1)));
  }

  protected onToday(): void {
    const now: Date = today();
    if (!this.isDisabled(now)) {
      this.activeDate.set(now);
      this.dateSelected.emit(now);
    }
  }

  protected onEscape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.cancelled.emit();
  }
  //#endregion

  //#region Public methods
  /** Moves keyboard focus to the active day, after the next render. */
  public focusActiveDay(): void {
    afterNextRender(
      () => this.grid()?.nativeElement.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus(),
      { injector: this.injector },
    );
  }
  //#endregion

  //#region Private methods
  private monthStart(months: number): Date {
    const active: Date = this.activeDate();
    return new Date(active.getFullYear(), active.getMonth() + months, 1);
  }

  private clamp(date: Date): Date {
    const min: Date | null = this.minDate();
    const max: Date | null = this.maxDate();
    if (min && date < min) {
      return min;
    }
    if (max && date > max) {
      return max;
    }
    return date;
  }

  private isDisabled(date: Date): boolean {
    const min: Date | null = this.minDate();
    const max: Date | null = this.maxDate();
    return (!!min && date < min) || (!!max && date > max);
  }

  private monthName(date: Date): string {
    return new Intl.DateTimeFormat(this.currentLocale(), { month: 'long', year: 'numeric' }).format(date);
  }
  //#endregion
}

function today(): Date {
  const now: Date = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function startOfDay(date: Date | null): Date | null {
  return date ? new Date(date.getFullYear(), date.getMonth(), date.getDate()) : null;
}

function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Moves by whole months and keeps the day, or the month's last day when it is shorter. */
function addMonthsKeepingDay(date: Date, months: number): Date {
  const target: Date = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay: number = endOfMonth(target).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(date.getDate(), lastDay));
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
