import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  InputSignal,
  linkedSignal,
  OnDestroy,
  OnInit,
  output,
  OutputEmitterRef,
  signal,
  Signal,
  TemplateRef,
  viewChild,
  ViewContainerRef,
  WritableSignal,
} from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { FormViewMode } from '../../helpers/form-view-mode';
import {
  DatePart,
  formatDateText,
  formatTimeText,
  getDatePattern,
  parseDateText,
  parseIsoValue,
  parseTimeText,
  toIsoDate,
  toIsoDateTime,
} from '../../helpers/locale-format';
import { readPopoverOffset, withPopoverOffset } from '../../helpers/popover-overlay';
import { LocaleService } from '../../services/locale.service';
import { CalendarComponent } from '../calendar/calendar.component';

let nextCalendarId = 0;

/** What a `lib-date-input` holds: a day, or a day and a time. */
export type DateInputMode = 'date' | 'datetime';

/**
 * A date field, or a date and time field, that follows the application's language.
 *
 * The native `<input type="date">` shows dates in the operating system's format, whatever language
 * the application is in. This field shows and reads dates in the language the application chose
 * (see `LocaleService`): `05/12/2026` in Portuguese, `12/05/2026` in English. The user can type the
 * date or pick it from a calendar (the calendar button, or Alt+Down in the field).
 *
 * It is a form control. The value has the same shape the native inputs give, so it can replace them
 * without changing what the form holds:
 *
 * - `date` mode: a `yyyy-MM-dd` string, such as `2026-12-05`.
 * - `datetime` mode: a local `yyyy-MM-ddTHH:mm` string, such as `2026-12-05T14:30`.
 * - `null` when the field is empty or the text is not a valid date.
 *
 * It also accepts a `Date` as the value. It adds these validation errors: `dateInvalid` when the
 * text is not a date, `dateMin` and `dateMax` when the date is outside `min` and `max`.
 *
 * In a form view that is not being edited, a field bound by `formControlName` shows its value as text.
 */
@Component({
  selector: 'lib-date-input',
  templateUrl: './date-input.component.html',
  styleUrls: ['./date-input.component.scss'],
  imports: [CalendarComponent],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DateInputComponent), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => DateInputComponent), multi: true },
  ],
  host: {
    class: 'lib-date-input',
  },
})
export class DateInputComponent implements ControlValueAccessor, Validator, OnDestroy, OnInit {
  //#region Inputs and outputs
  /** Whether the field holds a day (`date`) or a day and a time (`datetime`). Defaults to `date`. */
  public readonly mode: InputSignal<DateInputMode> = input<DateInputMode>('date');
  /** Earliest allowed day: a `Date` or a `yyyy-MM-dd` string. Defaults to no limit. */
  public readonly min: InputSignal<Date | string | null | undefined> = input<Date | string | null>();
  /** Latest allowed day: a `Date` or a `yyyy-MM-dd` string. Defaults to no limit. */
  public readonly max: InputSignal<Date | string | null | undefined> = input<Date | string | null>();
  /** Lets the user see and focus the value but not change it. Defaults to `false`. */
  public readonly readOnly: InputSignal<boolean> = input(false);
  /** Space-separated `id`s of the elements that describe the field, set as `aria-describedby` on the date and time fields. None by default. */
  public readonly describedBy: InputSignal<string | undefined> = input<string>();
  /** Shows the field as invalid, for example when the form was touched. Defaults to `false`. */
  public readonly invalid: InputSignal<boolean> = input(false);
  /** Accessible name of the date text field, when no visible label names it. Defaults to none. */
  public readonly ariaLabel: InputSignal<string | undefined> = input<string>();
  /** `id` of the text field, so a `<label for>` can name it. `lib-form-input` sets it for its group's label. No `id` by default. */
  public readonly inputId: InputSignal<string | undefined> = input<string>();

  /** Emits when a text field of the input loses focus. */
  public readonly blurred: OutputEmitterRef<void> = output<void>();
  /** Emits when a text field of the input gains focus. */
  public readonly focused: OutputEmitterRef<void> = output<void>();
  /** Emits on every keystroke in a text field. */
  public readonly inputChanged: OutputEmitterRef<void> = output<void>();
  //#endregion

  //#region Variables
  private readonly injector: Injector = inject(Injector);
  private readonly localeService: LocaleService = inject(LocaleService);
  private readonly overlay: Overlay = inject(Overlay);
  private readonly viewContainerRef: ViewContainerRef = inject(ViewContainerRef);

  private readonly container: Signal<ElementRef<HTMLElement> | undefined> =
    viewChild<ElementRef<HTMLElement>>('container');
  private readonly dateField: Signal<ElementRef<HTMLInputElement> | undefined> =
    viewChild<ElementRef<HTMLInputElement>>('dateField');
  private readonly calendarTemplate: Signal<TemplateRef<unknown> | undefined> =
    viewChild<TemplateRef<unknown>>('calendarTemplate');

  private overlayRef?: OverlayRef;
  private onChange: (value: string | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  private onValidatorChange: () => void = () => undefined;

  /** The current value as a date, or `null`. */
  private readonly current: WritableSignal<Date | null> = signal(null);
  /** Set when the typed text could not be read as a date or time. */
  private readonly hasTypingError: WritableSignal<boolean> = signal(false);
  //#endregion

  //#region Properties
  /** The calendar's id, which the date field points at with `aria-controls` while it is open. */
  protected readonly calendarId: string = `lib-date-input-calendar-${nextCalendarId++}`;
  protected readonly isDisabled: WritableSignal<boolean> = signal(false);
  protected readonly isOpen: WritableSignal<boolean> = signal(false);
  protected readonly viewMode: FormViewMode = new FormViewMode();

  protected readonly locale: Signal<string> = computed(() => this.localeService.locale());

  /** The text in the date field. Follows the value and the language, and the user's typing in between. */
  protected readonly dateText: WritableSignal<string> = linkedSignal(() => {
    const value: Date | null = this.current();
    return value ? formatDateText(value, this.locale()) : '';
  });

  /** The text in the time field. Follows the value and the language, and the user's typing in between. */
  protected readonly timeText: WritableSignal<string> = linkedSignal(() => {
    const value: Date | null = this.current();
    return value ? formatTimeText(value, this.locale()) : '';
  });

  /** The value as text, for the view mode. */
  protected readonly shownText: Signal<string> = computed(() => {
    const value: Date | null = this.current();
    if (!value) {
      return '';
    }
    const date: string = formatDateText(value, this.locale());
    return this.mode() === 'datetime' ? `${date} ${formatTimeText(value, this.locale())}` : date;
  });

  /** The date order in the language's own words, such as `dia/mês/ano`. */
  protected readonly datePlaceholder: Signal<string> = computed(() => {
    const locale: string = this.locale();
    const { order, separator } = getDatePattern(locale);
    try {
      const names: Intl.DisplayNames = new Intl.DisplayNames(locale, { type: 'dateTimeField' });
      return order.map((part: DatePart) => names.of(part) ?? part).join(separator);
    } catch {
      return order.join(separator);
    }
  });

  /**
   * Accessible name of the time field: the field's name, if any, then the word for "hour" in the
   * application's language, from `Intl` so the library needs no translation key.
   */
  protected readonly timeLabel: Signal<string> = computed(() => {
    let hour = 'Time';
    try {
      hour = new Intl.DisplayNames(this.locale(), { type: 'dateTimeField' }).of('hour') ?? hour;
    } catch {
      // Keep the fallback.
    }
    return [this.ariaLabel(), hour].filter(Boolean).join(', ');
  });

  protected readonly calendarSelection: Signal<Date | null> = computed(() => this.current());
  protected readonly isFieldInvalid: Signal<boolean> = computed(() => this.invalid() || this.hasTypingError());
  //#endregion

  //#region Constructor and Angular life cycle methods
  constructor() {
    // A new `min` or `max` changes the errors, so the form must validate again, for example the
    // end of a date range whose `min` is the start's value. The first run only records the limits.
    let previous: string | undefined;
    effect(() => {
      const limits: string = JSON.stringify([limitKey(this.min()), limitKey(this.max())]);
      if (previous !== undefined && previous !== limits) {
        this.onValidatorChange();
      }
      previous = limits;
    });
  }

  public ngOnInit(): void {
    this.viewMode.connect();
  }

  public ngOnDestroy(): void {
    this.disposeOverlay();
  }
  //#endregion

  //#region ControlValueAccessor and Validator
  /** Sets the value from the form. Accepts a `Date`, `yyyy-MM-dd`, `yyyy-MM-ddTHH:mm` or `null`. */
  public writeValue(value: unknown): void {
    this.hasTypingError.set(false);
    this.current.set(parseIsoValue(value));
  }

  /** Registers the form's change callback. */
  public registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }

  /** Registers the form's touched callback. */
  public registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  /** Enables or disables the field from the form. */
  public setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
    if (isDisabled) {
      this.close(false);
    }
  }

  /** Reports `dateInvalid`, `dateMin` and `dateMax`. */
  public validate(_control: AbstractControl): ValidationErrors | null {
    if (this.hasTypingError()) {
      return { dateInvalid: true };
    }
    const value: Date | null = this.current();
    if (!value) {
      return null;
    }
    const day: Date = new Date(value.getFullYear(), value.getMonth(), value.getDate());
    const min: Date | null = parseIsoValue(this.min());
    const max: Date | null = parseIsoValue(this.max());
    if (min && day < new Date(min.getFullYear(), min.getMonth(), min.getDate())) {
      return { dateMin: { min: toIsoDate(min), actual: toIsoDate(day) } };
    }
    if (max && day > new Date(max.getFullYear(), max.getMonth(), max.getDate())) {
      return { dateMax: { max: toIsoDate(max), actual: toIsoDate(day) } };
    }
    return null;
  }

  /** Registers the callback that re-runs validation. */
  public registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }
  //#endregion

  //#region Event handlers
  protected onDateTyped(event: Event): void {
    this.dateText.set((<HTMLInputElement>event.target).value);
    this.inputChanged.emit();
  }

  protected onTimeTyped(event: Event): void {
    this.timeText.set((<HTMLInputElement>event.target).value);
    this.inputChanged.emit();
  }

  protected onFieldFocus(event: FocusEvent): void {
    // Moving between the date and the time box stays inside the field.
    if (!this.isInsideField(event.relatedTarget)) {
      this.focused.emit();
    }
  }

  protected onFieldBlur(event: FocusEvent): void {
    // The value is read when focus leaves the whole field, not the date box alone: in datetime
    // mode, committing on the way to the time box saved midnight and filled the time in.
    if (this.isInsideField(event.relatedTarget)) {
      return;
    }
    this.commitText();
    this.onTouched();
    this.blurred.emit();
  }

  protected onFieldKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' && event.altKey) {
      event.preventDefault();
      this.open();
    } else if (event.key === 'Enter') {
      this.commitText();
    } else if (event.key === 'Escape' && this.isOpen()) {
      // Closing the calendar must not also close a modal the field sits in.
      event.preventDefault();
      event.stopPropagation();
      this.close(true);
    }
  }

  protected onToggleClick(): void {
    if (this.isOpen()) {
      this.close(true);
    } else {
      this.open();
    }
  }

  protected onDatePicked(day: Date): void {
    const previous: Date | null = this.current();
    const value: Date = new Date(day.getFullYear(), day.getMonth(), day.getDate());
    if (this.mode() === 'datetime') {
      const time: { hours: number; minutes: number } | null = parseTimeText(this.timeText());
      value.setHours(time?.hours ?? previous?.getHours() ?? 0, time?.minutes ?? previous?.getMinutes() ?? 0);
    }
    this.setValue(value);
    this.onTouched();
    this.close(true);
  }

  protected onCalendarCancelled(): void {
    this.close(true);
  }
  //#endregion

  //#region Public methods
  /** Opens the calendar, unless the field is disabled or read-only. */
  public open(): void {
    const container: HTMLElement | undefined = this.container()?.nativeElement;
    const template: TemplateRef<unknown> | undefined = this.calendarTemplate();
    if (this.isOpen() || this.isDisabled() || this.readOnly() || !container || !template) {
      return;
    }

    // Read what was typed first. Focus moving to the calendar button stays inside the field, so no
    // blur saved it: the calendar would open on the old date, and a click outside would leave the
    // form holding the old value while the box showed the new one.
    this.commitText();

    this.overlayRef = this.overlay.create({
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop',
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      positionStrategy: this.overlay
        .position()
        .flexibleConnectedTo(container)
        .withPush(true)
        .withViewportMargin(8)
        .withPositions(
          withPopoverOffset(
            [
              { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
              { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' },
              { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top' },
            ],
            readPopoverOffset(container),
          ),
        ),
    });
    this.overlayRef.backdropClick().subscribe(() => this.close(false));
    this.overlayRef.attach(new TemplatePortal(template, this.viewContainerRef));
    this.isOpen.set(true);
    const overlayElement: HTMLElement = this.overlayRef.overlayElement;
    afterNextRender(() => overlayElement.querySelector<HTMLButtonElement>('.calendar-day[tabindex="0"]')?.focus(), {
      injector: this.injector,
    });
  }

  /** Closes the calendar. With `returnFocus`, focus goes back to the date field. */
  public close(returnFocus: boolean): void {
    if (!this.isOpen()) {
      return;
    }
    this.disposeOverlay();
    this.isOpen.set(false);
    if (returnFocus) {
      this.dateField()?.nativeElement.focus();
    }
  }
  //#endregion

  //#region Private methods
  private isInsideField(target: EventTarget | null): boolean {
    return target instanceof Node && !!this.container()?.nativeElement.contains(target);
  }

  /** Reads what the user typed and turns it into the value. */
  private commitText(): void {
    const dateText: string = this.dateText().trim();
    const timeText: string = this.timeText().trim();
    const isDateTime: boolean = this.mode() === 'datetime';

    if (dateText === '' && (!isDateTime || timeText === '')) {
      this.setValue(null);
      return;
    }

    const day: Date | null = parseDateText(dateText, this.locale());
    const time: { hours: number; minutes: number } | null =
      isDateTime && timeText !== '' ? parseTimeText(timeText) : null;
    if (!day || (isDateTime && timeText !== '' && !time)) {
      const hadValue: boolean = this.current() !== null;
      this.hasTypingError.set(true);
      this.current.set(null);
      // The text stays as typed, so the user can correct it.
      this.dateText.set(dateText);
      this.timeText.set(timeText);
      if (hadValue) {
        this.onChange(null);
      }
      this.onValidatorChange();
      return;
    }

    if (time) {
      day.setHours(time.hours, time.minutes);
    }
    this.setValue(day);
  }

  private setValue(value: Date | null): void {
    const hadTypingError: boolean = this.hasTypingError();
    this.hasTypingError.set(false);
    const previous: string | null = this.serialize(this.current());
    this.current.set(value);
    const next: string | null = this.serialize(value);
    if (next !== previous) {
      this.onChange(next);
    } else if (hadTypingError) {
      this.onValidatorChange();
    }
  }

  private serialize(value: Date | null): string | null {
    if (!value) {
      return null;
    }
    return this.mode() === 'datetime' ? toIsoDateTime(value) : toIsoDate(value);
  }

  private disposeOverlay(): void {
    this.overlayRef?.dispose();
    this.overlayRef = undefined;
  }
  //#endregion
}

/** A limit as a comparable key: its day, or `null`. */
function limitKey(limit: Date | string | null | undefined): string | null {
  const date: Date | null = parseIsoValue(limit);
  return date ? toIsoDate(date) : null;
}
