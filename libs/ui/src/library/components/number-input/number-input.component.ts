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
  OnInit,
  output,
  OutputEmitterRef,
  signal,
  Signal,
  viewChild,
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
import { formatLocaleNumber, getNumberSeparators, parseLocaleNumber } from '../../helpers/locale-format';
import { LocaleService } from '../../services/locale.service';

/** The symbol a currency shows and the side it sits on, in one locale. */
interface CurrencyAffix {
  symbol: string;
  position: 'prefix' | 'suffix';
  fractionDigits: number;
}

/**
 * A number field that follows the application's language.
 *
 * The native `<input type="number">` reads the decimal separator from the browser, so a user whose
 * browser is in English types `1.5` in an application shown in Portuguese, where `1,5` is expected.
 * This field reads and writes numbers in the language the application chose (see `LocaleService`):
 * `1.234,56` in Portuguese and `1,234.56` in English.
 *
 * While the field has focus it shows the number without thousands separators, to make editing easy.
 * When it loses focus it rounds to `decimals` and shows the separators again.
 *
 * It is a form control. The value is a `number`, or `null` when the field is empty or the text is
 * not a number. It adds these validation errors: `numberInvalid` when the text is not a number,
 * and `min` and `max`, with the same shape as Angular's own validators.
 *
 * The decimal key of the numeric keypad types the language's decimal separator. The arrow keys
 * add or subtract `step`.
 *
 * In a form view that is not being edited, a field bound by `formControlName` shows its value as text,
 * with the currency, prefix or suffix.
 */
@Component({
  selector: 'lib-number-input',
  templateUrl: './number-input.component.html',
  styleUrls: ['./number-input.component.scss'],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NumberInputComponent), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => NumberInputComponent), multi: true },
  ],
  host: {
    class: 'lib-number-input',
  },
})
export class NumberInputComponent implements ControlValueAccessor, OnInit, Validator {
  //#region Inputs and outputs
  /** Smallest allowed value. Defaults to no limit. */
  public readonly min: InputSignal<number | null | undefined> = input<number | null>();
  /** Largest allowed value. Defaults to no limit. */
  public readonly max: InputSignal<number | null | undefined> = input<number | null>();
  /** How much the arrow keys add or subtract. Defaults to `1`. */
  public readonly step: InputSignal<number> = input(1);
  /**
   * Most digits after the decimal separator; the value is rounded to it when the field loses
   * focus. `0` makes an integer field. Defaults to `3`, or to the currency's digits with `currency`.
   */
  public readonly decimals: InputSignal<number | undefined> = input<number>();
  /**
   * Fewest digits shown after the decimal separator, such as `2` to show `10,00`. Defaults to `0`,
   * or to the currency's digits with `currency`.
   */
  public readonly minDecimals: InputSignal<number | undefined> = input<number>();
  /** Whether to show thousands separators when the field does not have focus. Defaults to `true`. */
  public readonly grouping: InputSignal<boolean> = input(true);
  /** Text shown before the number, such as `R$`. Overrides the currency symbol. Defaults to none. */
  public readonly prefix: InputSignal<string | undefined> = input<string>();
  /** Text shown after the number, such as `%` or `kg`. Overrides the currency symbol. Defaults to none. */
  public readonly suffix: InputSignal<string | undefined> = input<string>();
  /**
   * ISO 4217 currency code, such as `BRL` or `USD`. Shows the currency symbol on the side the
   * language puts it, and sets the decimals the currency uses. The value stays a plain number.
   * Defaults to none.
   */
  public readonly currency: InputSignal<string | undefined> = input<string>();
  /** Lets the user see and focus the value but not change it. Defaults to `false`. */
  public readonly readOnly: InputSignal<boolean> = input(false);
  /** Space-separated `id`s of the elements that describe the field, set as `aria-describedby` on the field. None by default. */
  public readonly describedBy: InputSignal<string | undefined> = input<string>();
  /** Shows the field as invalid, for example when the form was touched. Defaults to `false`. */
  public readonly invalid: InputSignal<boolean> = input(false);
  /** Accessible name of the field, when no visible label names it. Defaults to none. */
  public readonly ariaLabel: InputSignal<string | undefined> = input<string>();
  /** `id` of the text field, so a `<label for>` can name it. `lib-form-input` sets it for its group's label. No `id` by default. */
  public readonly inputId: InputSignal<string | undefined> = input<string>();

  /** Emits when the field loses focus. */
  public readonly blurred: OutputEmitterRef<void> = output<void>();
  /** Emits when the field gains focus. */
  public readonly focused: OutputEmitterRef<void> = output<void>();
  /** Emits on every keystroke. */
  public readonly inputChanged: OutputEmitterRef<void> = output<void>();
  //#endregion

  //#region Variables
  private readonly field: Signal<ElementRef<HTMLInputElement> | undefined> =
    viewChild<ElementRef<HTMLInputElement>>('field');
  private readonly injector: Injector = inject(Injector);
  private readonly localeService: LocaleService = inject(LocaleService);

  private onChange: (value: number | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  private onValidatorChange: () => void = () => undefined;

  private readonly current: WritableSignal<number | null> = signal(null);
  private readonly hasTypingError: WritableSignal<boolean> = signal(false);
  private readonly hasFocus: WritableSignal<boolean> = signal(false);
  /** Whether the user typed since the field gained focus. Only typed values are rounded. */
  private wasEdited = false;
  //#endregion

  //#region Properties
  protected readonly isDisabled: WritableSignal<boolean> = signal(false);
  protected readonly viewMode: FormViewMode = new FormViewMode();
  protected readonly locale: Signal<string> = computed(() => this.localeService.locale());

  protected readonly currencyAffix: Signal<CurrencyAffix | null> = computed(() => {
    const currency: string | undefined = this.currency();
    if (!currency) {
      return null;
    }
    try {
      const format: Intl.NumberFormat = new Intl.NumberFormat(this.locale(), { style: 'currency', currency });
      const parts: Intl.NumberFormatPart[] = format.formatToParts(1);
      const symbolIndex: number = parts.findIndex((part: Intl.NumberFormatPart) => part.type === 'currency');
      const integerIndex: number = parts.findIndex((part: Intl.NumberFormatPart) => part.type === 'integer');
      return {
        symbol: parts[symbolIndex]?.value ?? currency,
        position: symbolIndex > integerIndex ? 'suffix' : 'prefix',
        fractionDigits: format.resolvedOptions().maximumFractionDigits ?? 2,
      };
    } catch {
      return null;
    }
  });

  protected readonly prefixText: Signal<string | undefined> = computed(() => {
    const affix: CurrencyAffix | null = this.currencyAffix();
    return this.prefix() ?? (affix?.position === 'prefix' ? affix.symbol : undefined);
  });

  protected readonly suffixText: Signal<string | undefined> = computed(() => {
    const affix: CurrencyAffix | null = this.currencyAffix();
    return this.suffix() ?? (affix?.position === 'suffix' ? affix.symbol : undefined);
  });

  protected readonly maxDecimals: Signal<number> = computed(
    () => this.decimals() ?? this.currencyAffix()?.fractionDigits ?? 3,
  );
  protected readonly fixedDecimals: Signal<number> = computed(() =>
    Math.min(this.minDecimals() ?? this.currencyAffix()?.fractionDigits ?? 0, this.maxDecimals()),
  );

  /** The text in the field. Follows the value, the language and focus, and the user's typing in between. */
  protected readonly text: WritableSignal<string> = linkedSignal(() => {
    const value: number | null = this.current();
    if (value === null) {
      return '';
    }
    const isEditing: boolean = this.hasFocus();
    return formatLocaleNumber(value, this.locale(), {
      minFractionDigits: isEditing ? 0 : this.fixedDecimals(),
      maxFractionDigits: isEditing ? 20 : this.maxDecimals(),
      grouping: !isEditing && this.grouping(),
    });
  });

  /** The value as text, for the view mode: the number with its currency, prefix or suffix. */
  protected readonly shownText: Signal<string> = computed(() => {
    const value: number | null = this.current();
    if (value === null) {
      return '';
    }

    const digits = {
      minimumFractionDigits: this.fixedDecimals(),
      maximumFractionDigits: this.maxDecimals(),
    };
    if (this.currencyAffix() && this.prefix() === undefined && this.suffix() === undefined) {
      return new Intl.NumberFormat(this.locale(), {
        ...digits,
        currency: this.currency(),
        style: 'currency',
        useGrouping: this.grouping(),
      }).format(value);
    }

    const number: string = formatLocaleNumber(value, this.locale(), {
      minFractionDigits: digits.minimumFractionDigits,
      maxFractionDigits: digits.maximumFractionDigits,
      grouping: this.grouping(),
    });
    // A no-break space keeps a unit on the line of its number. A percent sign sits next to it.
    const suffix: string | undefined = this.suffixText();
    const joint: string = suffix === '%' ? '' : '\u00a0';
    return [this.prefixText(), suffix ? number + joint + suffix : number].filter(Boolean).join('\u00a0');
  });

  protected readonly inputMode: Signal<string> = computed(() => (this.maxDecimals() > 0 ? 'decimal' : 'numeric'));
  protected readonly isFieldInvalid: Signal<boolean> = computed(() => this.invalid() || this.hasTypingError());
  //#endregion

  //#region Constructor and Angular life cycle methods
  constructor() {
    // A new `min` or `max` changes the errors, so the form must validate again. The first run
    // only records the starting limits: the form validates on its own when it attaches.
    let previous: string | undefined;
    effect(() => {
      const limits: string = JSON.stringify([this.min(), this.max()]);
      if (previous !== undefined && previous !== limits) {
        this.onValidatorChange();
      }
      previous = limits;
    });

    // Gaining focus takes the grouping out of the text, and a browser drops the selection when a
    // field's value changes. This effect runs just before the template writes the new text, so it is
    // the last moment to read the selection.
    let hadFocus = false;
    effect(() => {
      const hasFocus: boolean = this.hasFocus();
      const text: string = this.text();
      const field: HTMLInputElement | undefined = this.field()?.nativeElement;
      if (hasFocus && !hadFocus && field) {
        this.keepSelection(field, text);
      }
      hadFocus = hasFocus;
    });
  }

  public ngOnInit(): void {
    this.viewMode.connect();
  }
  //#endregion

  //#region ControlValueAccessor and Validator
  /** Sets the value from the form. Accepts a number, a numeric string such as `"12.5"`, or `null`. */
  public writeValue(value: unknown): void {
    this.hasTypingError.set(false);
    if (value === null || value === undefined || value === '') {
      this.current.set(null);
      return;
    }
    const number: number = typeof value === 'number' ? value : Number(value);
    this.current.set(Number.isFinite(number) ? number : null);
  }

  /** Registers the form's change callback. */
  public registerOnChange(fn: (value: number | null) => void): void {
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
      // The view mode takes the field away without a blur, and it must not come back ungrouped.
      this.hasFocus.set(false);
    }
  }

  /** Reports `numberInvalid`, `min` and `max`. */
  public validate(_control: AbstractControl): ValidationErrors | null {
    if (this.hasTypingError()) {
      return { numberInvalid: true };
    }
    const value: number | null = this.current();
    if (value === null) {
      return null;
    }
    const min: number | null | undefined = this.min();
    const max: number | null | undefined = this.max();
    if (min !== null && min !== undefined && value < min) {
      return { min: { min, actual: value } };
    }
    if (max !== null && max !== undefined && value > max) {
      return { max: { max, actual: value } };
    }
    return null;
  }

  /** Registers the callback that re-runs validation. */
  public registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }
  //#endregion

  //#region Event handlers
  protected onFocus(): void {
    this.hasFocus.set(true);
    this.wasEdited = false;
    this.focused.emit();
  }

  protected onBlur(): void {
    // Leaving focus re-derives the text from the value, with separators. Only a value the user
    // typed is rounded: tabbing through a field must not change what the form holds.
    this.hasFocus.set(false);
    const value: number | null = this.current();
    if (this.wasEdited && !this.hasTypingError() && value !== null) {
      this.setValue(this.round(value));
    }
    this.wasEdited = false;
    this.onTouched();
    this.blurred.emit();
  }

  protected onTyped(event: Event): void {
    const text: string = (<HTMLInputElement>event.target).value;
    this.wasEdited = true;
    this.inputChanged.emit();

    const parsed: number | null = parseLocaleNumber(text, this.locale());
    if (parsed !== null && Number.isNaN(parsed)) {
      const hadValue: boolean = this.current() !== null;
      this.hasTypingError.set(true);
      this.current.set(null);
      if (hadValue) {
        this.onChange(null);
      }
      this.onValidatorChange();
    } else {
      this.setValue(parsed);
    }

    // Keep what the user typed on screen while the value follows it.
    this.text.set(text);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.readOnly()) {
      return;
    }

    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const direction: number = event.key === 'ArrowUp' ? 1 : -1;
      this.setValue(this.clamp(this.round((this.current() ?? 0) + direction * this.step())));
      return;
    }

    // The keypad's decimal key types "." on many layouts, whatever the language uses.
    if (event.code === 'NumpadDecimal' || event.key === 'Decimal') {
      event.preventDefault();
      this.insertText(<HTMLInputElement>event.target, getNumberSeparators(this.locale()).decimal);
    }
  }
  //#endregion

  //#region Private methods
  private setValue(value: number | null): void {
    const hadTypingError: boolean = this.hasTypingError();
    this.hasTypingError.set(false);
    if (value !== this.current()) {
      this.current.set(value);
      this.onChange(value);
    } else if (hadTypingError) {
      this.onValidatorChange();
    }
  }

  private round(value: number): number {
    // Shift by the exponent, not by multiplying: 1.005 * 100 is 100.49999999999999 in binary
    // floating point, so the product rounded 1.005 down to 1 at two decimals.
    const decimals: number = this.maxDecimals();
    const shifted: number = Math.round(Number(`${value}e${decimals}`));
    const rounded = Number(`${shifted}e-${decimals}`);
    return Number.isFinite(rounded) ? rounded : value;
  }

  private clamp(value: number): number {
    const min: number | null | undefined = this.min();
    const max: number | null | undefined = this.max();
    if (min !== null && min !== undefined && value < min) {
      return min;
    }
    if (max !== null && max !== undefined && value > max) {
      return max;
    }
    return value;
  }

  /** Puts the selection back on the same digits once the template has replaced the field's text with `text`. */
  private keepSelection(field: HTMLInputElement, text: string): void {
    const previous: string = field.value;
    if (previous === text) {
      return;
    }

    const { selectionDirection, selectionEnd, selectionStart } = field;
    const { group } = getNumberSeparators(this.locale());
    const move = (position: number | null): number =>
      position === null || position >= previous.length
        ? text.length
        : Math.min(previous.slice(0, position).split(group).join('').length, text.length);

    const start: number = move(selectionStart);
    const end: number = move(selectionEnd);

    // After the template's write, not together with a write of our own: Chrome moves the caret to the
    // end even when the value it is given is the one it has.
    afterNextRender(
      { write: () => field.setSelectionRange(start, end, selectionDirection ?? 'none') },
      {
        injector: this.injector,
      },
    );
  }

  private insertText(field: HTMLInputElement, text: string): void {
    const start: number = field.selectionStart ?? field.value.length;
    const end: number = field.selectionEnd ?? field.value.length;
    field.setRangeText(text, start, end, 'end');
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }
  //#endregion
}
