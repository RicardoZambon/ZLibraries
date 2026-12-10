import { CommonModule, formatDate } from '@angular/common';
import {
  AfterContentInit,
  Component,
  computed,
  DestroyRef,
  DoCheck,
  inject,
  input,
  InputSignal,
  LOCALE_ID,
  model,
  ModelSignal,
  OnInit,
  output,
  OutputEmitterRef,
  Signal,
  signal,
  WritableSignal,
} from '@angular/core';
import {
  AbstractControl,
  ControlContainer,
  FormControl,
  FormGroup,
  FormGroupDirective,
  FormGroupName,
  FormsModule,
  NgControl,
  ReactiveFormsModule,
} from '@angular/forms';
import { takeUntil } from 'rxjs';
import {
  formatDateText,
  formatLocaleNumber,
  formatTimeText,
  parseDigitsInfo,
  parseIsoValue,
} from '../../helpers/locale-format';
import { FormService } from '../../services';
import { LocaleService } from '../../services/locale.service';
import { BaseComponent } from '../base.component';
import { DateInputComponent } from '../date-input/date-input.component';
import { NumberInputComponent } from '../number-input/number-input.component';
import { HostControlBridge } from './host-control-bridge';

/**
 * A single form field without a label. It edits a control of the surrounding `[formGroup]` named by
 * `controlName`, or shows `fixedValue` when there is no control. While the form is disabled and
 * the `FormService` is not in edit mode, it shows the value as text instead of an input.
 *
 * Outside a form view it also works on its own: bind `[formControl]`, `formControlName` or
 * `[(ngModel)]` on the tag itself. With the control on the tag the field is always an input, even
 * under a `FormService`, and a disabled control shows a disabled input.
 */
@Component({
  selector: 'lib-form-input',
  templateUrl: './form-input.component.html',
  styleUrls: ['./form-input.component.scss'],
  imports: [CommonModule, DateInputComponent, FormsModule, NumberInputComponent, ReactiveFormsModule],
  // A factory rather than useExisting, so a field outside any [formGroup] can still be created.
  viewProviders: [{ provide: ControlContainer, useFactory: () => inject(FormGroupDirective, { optional: true }) }],
  host: {
    '[class.full-height]': 'isFullHeight()',
    // Clears a stray `type` attribute for the same reason as FormInputGroupComponent — see the
    // comment there. Applies when a consumer sets `type` on `lib-form-input` directly.
    '[attr.type]': 'null',
  },
})
export class FormInputComponent extends BaseComponent implements AfterContentInit, DoCheck, OnInit {
  //#region ViewChilds, Inputs, Outputs
  /** Accepted for parity with `lib-form-input-group`, but this component's template does not apply it. Defaults to `false`. */
  public readonly autofocus: InputSignal<boolean> = input(false);
  /** Name of the control in the surrounding form group to edit. Leave empty to show `fixedValue` instead. */
  public readonly controlName: InputSignal<string> = input('');
  /**
   * Space-separated `id`s of the elements that describe the field, such as an error message or a
   * help text. The input carries them as `aria-describedby`. None by default.
   */
  public readonly describedBy: InputSignal<string | undefined> = input<string>();
  /** Control whose value is shown in read-only mode instead of `controlName`'s, for example a display name next to an ID. */
  public readonly disabledControlName: InputSignal<string | undefined> = input<string>();
  /** Styles a read-only input like a disabled one. Defaults to `true`. */
  public readonly displayReadOnlyAsDisabled: InputSignal<boolean> = input(true);
  /**
   * `id` of the native input or textarea, so a `<label for>` can name it. `lib-form-input-group`
   * sets it for its own label. No `id` by default.
   */
  public readonly inputId: InputSignal<string | undefined> = input<string>();
  /** Shows the field in its error style. Defaults to `false`. */
  public readonly invalid: InputSignal<boolean> = input(false);
  /** Disables the input when it shows `fixedValue` (no `controlName`). Has no effect on a form control. Defaults to `true`. */
  public readonly isDisabled: InputSignal<boolean> = input(true);
  /** Lets the field grow to the full height of its container, for example a tall textarea. Defaults to `false`. */
  public readonly isFullHeight: InputSignal<boolean> = input(false);
  /** Maximum number of characters for text inputs and textareas. No limit by default. */
  public readonly maxLength: InputSignal<number | undefined> = input<number>();
  /** Minimum value for a `number` field. No minimum by default. */
  public readonly min: InputSignal<number | undefined> = input<number>();
  /** Makes a control-bound text-like input read-only while it stays focusable. Defaults to `false`. */
  public readonly readOnly: InputSignal<boolean> = input(false);
  /** Visible number of lines for a `textarea` field. */
  public readonly rows: InputSignal<number | undefined> = input<number>();
  /** Increment for a `number` field. Defaults to `1`. */
  public readonly step: InputSignal<number> = input(1);
  /**
   * Kind of field: `textarea`, `checkbox` (shown as a switch), or any native input type such as
   * `text`, `number`, `date` or `datetime-local`. Defaults to `text`.
   *
   * `date` and `datetime-local` render `lib-date-input`, and `number` renders `lib-number-input`, so
   * dates and numbers show and are typed in the application's language. The control's value keeps
   * the native shape: `yyyy-MM-dd`, `yyyy-MM-ddTHH:mm` or a number.
   */
  public readonly type: InputSignal<string> = input('text');

  // Both are written by this component as well as bound by a parent, so they are models rather
  // than inputs: `fixedValue` is two-way bound through ngModel, and `format` is part of the public
  // two-way contract.
  /** Value shown and edited when there is no `controlName`. Supports two-way binding. */
  public readonly fixedValue: ModelSignal<any> = model<any>();
  /**
   * Display format for the read-only value: a `DatePipe` pattern for date types, or a
   * `DecimalPipe` digits string for `number`, such as `1.2-2`. Without it, dates show in the
   * application's language (`05/12/2026` in Portuguese) and numbers with up to three decimals.
   */
  public readonly format: ModelSignal<string | undefined> = model<string>();

  // Deliberately NOT named blur/change/input/focus. <lib-form-input> is a real DOM
  // element, so an output sharing a native event name fires the consumer's handler
  // twice for the bubbling events and shadows the native one for the rest.
  /** Emits when the input loses focus. */
  public readonly blurred: OutputEmitterRef<void> = output<void>();
  /** Emits the native `change` event of a checkbox that shows `fixedValue`. */
  public readonly changed: OutputEmitterRef<any> = output<any>();
  /** Emits the new value when the user edits `fixedValue`. */
  public readonly fixedValueChanged: OutputEmitterRef<string> = output<string>();
  /** Emits when the input gains focus. */
  public readonly focused: OutputEmitterRef<void> = output<void>();
  /** Emits on every native `input` event, that is, each time the user types or toggles. */
  public readonly inputChanged: OutputEmitterRef<void> = output<void>();
  //#endregion

  //#region Host listeners
  //#endregion

  //#region Variables
  // Both are null when the field is used on its own, outside a [formGroup] or a form view.
  protected readonly formGroupDirective: FormGroupDirective = inject(FormGroupDirective, { optional: true })!;
  protected readonly formGroupName: FormGroupName = inject(FormGroupName, { optional: true })!;
  protected readonly formService: FormService = inject(FormService, { optional: true })!;
  /** Set when `[formControl]`, `formControlName` or `[(ngModel)]` sits on this tag. */
  protected readonly bridge: HostControlBridge | null = this.createBridge();
  private readonly angularLocale: string = inject(LOCALE_ID);
  private readonly localeService: LocaleService = inject(LocaleService);

  /**
   * Bumped on every event the form emits -- a status change, a value change, a reset.
   *
   * A FormGroup is not a signal, so the template could not track whether the form is enabled or
   * what a control holds. Angular's own `NgControlStatus` notified this view by accident, but only
   * while an input was on screen and only when that control's own status moved. So the field never
   * turned into an input when a multi-editor enabled its form, and a control kept disabled through
   * an edit stayed an input after the edit was cancelled.
   *
   * A change made with `emitEvent: false` emits nothing, and still reaches no one.
   */
  private readonly formChanged: WritableSignal<number> = signal(0);

  /** Bumped on every event of the control bound on this tag, as `formChanged` is for the form. */
  private readonly hostChanged: WritableSignal<number> = signal(0);
  //#endregion

  //#region Properties
  /**
   * Whether the field is an input rather than a read-only value. Both halves are read every time:
   * with `||` the edit-mode signal went untracked whenever the form happened to be enabled.
   */
  protected readonly isEditable: Signal<boolean> = computed(() => {
    this.formChanged();
    // A control bound on this tag owns the field: a FormService above it belongs to some view
    // around the field, such as a details view or the filters popover, not to this control.
    if (this.bridge || !this.formService) {
      return true;
    }
    const isFormEnabled: boolean = this.formGroupDirective?.form?.enabled ?? false;
    const isEditMode: boolean = this.formService.isEditMode;
    return isFormEnabled || isEditMode;
  });

  /** What the read-only face shows: the fixed value, or else the control's current value. */
  protected readonly shownValue: Signal<any> = computed(() => {
    this.formChanged();
    if (this.bridge) {
      return this.fixedValue() ?? this.bridge.control.value;
    }
    return (
      this.fixedValue() ?? this.formGroupDirective?.form?.get(this.disabledControlName() ?? this.controlName())?.value
    );
  });

  /**
   * Whether the input shows its error style, and tells assistive technology it is invalid. The
   * control counts once it is invalid and touched, as `ng-invalid.ng-touched` does for the style.
   */
  protected readonly shownInvalid: Signal<boolean> = computed(() => {
    this.hostChanged();
    this.formChanged();
    const control: AbstractControl | null | undefined = this.bridge ? this.bridge.host : this.formControl;
    return this.invalid() || (!!control && control.invalid && control.touched);
  });

  /** The read-only face's text, in the application's language. */
  protected readonly shownText: Signal<string> = computed(() => this.toDisplayText(this.shownValue()));

  /** The text of the disabled input that shows `fixedValue`, in the application's language. */
  protected readonly fixedText: Signal<string> = computed(() => this.toDisplayText(this.fixedValue()));

  /** Fraction digits for a number field, read from `format`. */
  protected readonly numberDigits: Signal<{ minFractionDigits: number; maxFractionDigits: number }> = computed(
    () => parseDigitsInfo(this.format()) ?? { minFractionDigits: 0, maxFractionDigits: 3 },
  );

  protected get formControl(): FormControl<any> | null {
    return this.controlName() ? <FormControl>this.formGroup.get(this.controlName()) : null;
  }

  protected get formControlName(): string {
    return [...this.parentGroups, this.controlName()].join('.');
  }

  protected get formGroup(): FormGroup {
    let formGroup: FormGroup = this.formGroupDirective.form;
    for (const group of this.parentGroups) {
      formGroup = <FormGroup>formGroup.get(group);
    }
    return formGroup;
  }

  protected get isFormControl(): boolean {
    return !!this.controlName() && this.controlName().length > 0;
  }

  protected get parentGroups(): string[] {
    return this.formGroupName?.path ?? [];
  }

  protected get stepAttributeValue(): number | null {
    if (this.type() === 'number') {
      return this.step();
    }
    return null;
  }

  protected get minAttributeValue(): number | null {
    if (this.type() === 'number') {
      return this.min() ?? null;
    }
    return null;
  }
  //#endregion

  //#region Constructor and Angular life cycle methods
  constructor() {
    super();
  }

  public ngOnInit(): void {
    this.bridge?.control.events
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.formChanged.update((count: number) => count + 1));

    this.formGroupDirective?.form?.events
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.formChanged.update((count: number) => count + 1));

    switch (this.type()) {
      case 'number':
        if (this.formControl) {
          this.formControl.valueChanges.pipe(takeUntil(this.destroy$)).subscribe((value: any) => {
            if (value !== null && value === '') {
              this.formControl?.setValue(null);
            }
          });
        }
        break;

      case 'date':
        if (this.formControl) {
          this.formControl.valueChanges.pipe(takeUntil(this.destroy$)).subscribe((value: any) => {
            if (value !== null) {
              try {
                if (value !== formatDate(value, 'yyyy-MM-dd', 'en')) {
                  this.formControl?.setValue(formatDate(value, 'yyyy-MM-dd', 'en'), { emitEvent: false });
                }
              } catch {
                this.formControl?.setValue(null, { emitEvent: false });
              }
            }
          });
        }
        break;
    }
  }

  // Content init rather than init: a formControlName on this tag sets its control up only after
  // this component's ngOnInit has run.
  public ngAfterContentInit(): void {
    this.bridge?.syncHost();
  }

  // The app can bind another control at any time; follow it, so errors and touched state come
  // from the control on the tag now, not the first one.
  public ngDoCheck(): void {
    this.bridge?.syncHost();
  }
  //#endregion

  //#region Event handlers
  protected onBlur(): void {
    this.bridge?.markAsTouched();
    this.blurred.emit();
  }

  protected onChange(value: any): void {
    this.changed.emit(value);
  }

  protected onFocus(): void {
    this.focused.emit();
  }

  protected onInput(): void {
    this.inputChanged.emit();
  }

  protected onValueChanged(newText: string): void {
    this.fixedValue.set(newText);
    this.fixedValueChanged.emit(newText);
  }
  //#endregion

  //#region Public methods
  //#endregion

  //#region Private methods
  private createBridge(): HostControlBridge | null {
    const ngControl: NgControl | null = inject(NgControl, { optional: true, self: true });
    if (!ngControl) {
      return null;
    }
    const bridge: HostControlBridge = new HostControlBridge(ngControl, () =>
      this.hostChanged.update((count: number) => count + 1),
    );
    inject(DestroyRef).onDestroy(() => bridge.dispose());
    return bridge;
  }

  /**
   * Formats a value for the read-only face. Dates and numbers follow the application's language
   * (`LocaleService`). An explicit `format` on a date field is still a `DatePipe` pattern; on a
   * number field it is a `DecimalPipe` digits string, applied in the application's language.
   */
  private toDisplayText(value: any): string {
    if (value === null || value === undefined || value === '') {
      return '';
    }
    const locale: string = this.localeService.locale();
    const format: string | undefined = this.format();

    switch (this.type()) {
      case 'date':
      case 'datetime-local': {
        const date: Date | null = parseIsoValue(value);
        if (!date) {
          return String(value);
        }
        if (format) {
          return formatDate(date, format, this.angularLocale);
        }
        const day: string = formatDateText(date, locale);
        return this.type() === 'date' ? day : `${day} ${formatTimeText(date, locale)}`;
      }
      case 'number': {
        const number: number = typeof value === 'number' ? value : Number(value);
        return Number.isFinite(number) ? formatLocaleNumber(number, locale, this.numberDigits()) : String(value);
      }
      default:
        return String(value);
    }
  }
  //#endregion
}
