import { KeyValuePipe, NgStyle, NgTemplateOutlet } from '@angular/common';
import {
  AfterContentInit,
  Component,
  computed,
  DestroyRef,
  DoCheck,
  inject,
  input,
  InputSignal,
  OnInit,
  Signal,
  signal,
  TemplateRef,
  WritableSignal,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  FormGroupDirective,
  FormGroupName,
  NgControl,
  ReactiveFormsModule,
  ValidationErrors,
} from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { filter, takeUntil } from 'rxjs';
import { FormService } from '../../services';
import { BaseComponent } from '../base.component';
import { FormInputComponent } from '../form-input/form-input.component';
import { HostControlBridge } from '../form-input/host-control-bridge';
import { SkeletonComponent } from '../skeleton/skeleton.component';

/**
 * A labelled form field: a label, a `lib-form-input` (or your own template), its validation
 * messages and optional notes. It shows a placeholder while the field or the form is loading.
 *
 * Outside a form view it also works on its own: bind `[formControl]`, `formControlName` or
 * `[(ngModel)]` on the tag itself instead of `controlName`. No `FormService` is needed then, and
 * one above the field is ignored: the field is always an input.
 */
@Component({
  selector: 'lib-form-input-group',
  templateUrl: './form-input-group.component.html',
  styleUrls: ['./form-input-group.component.scss'],
  imports: [
    FormInputComponent,
    KeyValuePipe,
    NgStyle,
    NgTemplateOutlet,
    ReactiveFormsModule,
    SkeletonComponent,
    TranslatePipe,
  ],
  host: {
    '[class.full-height]': 'isFullHeight()',
    // Angular keeps static attributes in the DOM even when a directive consumes them as an
    // @Input(), so `type="checkbox"` would linger on this host element — where
    // @tailwindcss/forms' tag-agnostic `[type="checkbox"]` base rules style the host itself as
    // a checkbox (1px border, white fill, height:1rem). Clearing the attribute removes the
    // stray box for every type while leaving the `type` @Input() untouched.
    '[attr.type]': 'null',
  },
})
export class FormInputGroupComponent extends BaseComponent implements AfterContentInit, DoCheck, OnInit {
  //#region ViewChilds, Inputs, Outputs
  /** Passed to the inner `lib-form-input`, which does not apply it yet. Defaults to `false`. */
  public readonly autofocus: InputSignal<boolean> = input(false);
  /** Vertical alignment of the field in its cell: `start`, `center` or `end`. Defaults to `center`. */
  public readonly alignContent: InputSignal<'center' | 'end' | 'start'> = input<'center' | 'end' | 'start'>('center');
  /**
   * Name of the control in the surrounding form group. Its errors and loading state drive the
   * messages. Required unless `[formControl]`, `formControlName` or `[(ngModel)]` sits on this tag.
   */
  public readonly controlName: InputSignal<string> = input('');
  /**
   * Space-separated `id`s of elements outside the field that describe it, such as a help text. The
   * input carries them as `aria-describedby`, ahead of the error message while that shows. None by default.
   */
  public readonly describedBy: InputSignal<string | undefined> = input<string>();
  /** Value passed to the inner `lib-form-input` as its `fixedValue`. */
  public readonly fixedValue: InputSignal<any> = input<any>();
  /** Display format passed to the inner `lib-form-input`: a date pattern or a number digits string. */
  public readonly format: InputSignal<string | undefined> = input<string>();
  /**
   * `id` of the native input, which the label names with `for`. Defaults to a generated id. A
   * custom `template` must put this id on its own input for the label to name it.
   */
  public readonly inputId: InputSignal<string | undefined> = input<string>();
  /** Text of the label, as a translation key. Defaults to empty. */
  public readonly label: InputSignal<string> = input('');
  /** Passed to the inner `lib-form-input`; disables it only when it shows a fixed value. Defaults to `true`. */
  public readonly isDisabled: InputSignal<boolean> = input(true);
  /** Lets the field grow to the full height of its container. Defaults to `false`. */
  public readonly isFullHeight: InputSignal<boolean> = input(false);
  /** Maximum number of characters for text inputs and textareas. No limit by default. */
  public readonly maxLength: InputSignal<number | undefined> = input<number>();
  /** Minimum value for a `number` field. No minimum by default. */
  public readonly min: InputSignal<number | undefined> = input<number>();
  /** Hint shown in small italics under the field, as a translation key. Defaults to empty. */
  public readonly notes: InputSignal<string> = input('');
  /** Makes the input read-only while it stays focusable. Defaults to `false`. */
  public readonly readOnly: InputSignal<boolean> = input(false);
  /** Visible number of lines for a `textarea` field. */
  public readonly rows: InputSignal<number | undefined> = input<number>();
  /** Shows the label column. When `false`, the field spans the full width. Defaults to `true`. */
  public readonly showLabel: InputSignal<boolean> = input(true);
  /** Increment for a `number` field. Defaults to `1`. */
  public readonly step: InputSignal<number> = input(1);
  /** Your own template to render in place of the default `lib-form-input`. */
  public readonly template: InputSignal<TemplateRef<any> | undefined> = input<TemplateRef<any>>();
  /** Kind of field, passed to the inner `lib-form-input`, for example `text`, `number`, `date`, `checkbox` or `textarea`. Defaults to `text`. */
  public readonly type: InputSignal<string> = input('text');
  /**
   * Messages per validation error key, as translation keys, for example
   * `{ required: 'Validation-Required' }`. Only errors listed here show a message, once the control is touched.
   */
  public readonly validations: InputSignal<{ [id: string]: string }> = input<{ [id: string]: string }>({});
  //#endregion

  //#region Host listeners
  //#endregion

  //#region Variables
  private static instances = 0;

  /**
   * What the label's `for` and the input's `id` share. It used to be the control name, which no
   * input carried, so the label named nothing: a click on it did not focus the field and a screen
   * reader announced the field without its label.
   */
  protected readonly resolvedInputId: Signal<string> = computed(() => this.inputId() ?? this.generatedInputId);
  private readonly generatedInputId: string = `lib-form-input-${FormInputGroupComponent.instances++}`;

  // Both are null when the field is used on its own, outside a [formGroup] or a form view.
  protected readonly formGroupDirective: FormGroupDirective = inject(FormGroupDirective, { optional: true })!;
  protected readonly formGroupName: FormGroupName = inject(FormGroupName, { optional: true })!;
  protected formService: FormService = inject(FormService, { optional: true })!;
  protected readonly loadingField: WritableSignal<boolean> = signal(false);
  /** Set when `[formControl]`, `formControlName` or `[(ngModel)]` sits on this tag. */
  protected readonly bridge: HostControlBridge | null = this.createBridge();

  /**
   * Whether the whole form is loading its first model. Never true without a `FormService`, nor for a
   * control bound on this tag: a FormService above it belongs to the view around the field.
   */
  protected readonly formLoading: Signal<boolean> = computed(
    () => !this.bridge && !!this.formService && this.formService.loading && this.formService.model === null,
  );

  /**
   * Bumped on every event the control emits -- a value, status or touched change.
   *
   * A FormControl is not a signal, so the template could not track the control's errors or whether
   * it was touched. A change the field made itself redrew it, but one made from outside did not: the
   * server's errors after a save turned the input red and left the message hidden until the user
   * typed again, and a save marking every field as touched showed no required message at all.
   */
  private readonly controlChanged: WritableSignal<number> = signal(0);
  //#endregion

  //#region Properties
  protected readonly errors: Signal<ValidationErrors | null> = computed(() => {
    this.controlChanged();
    return this.formControl?.errors ?? null;
  });

  protected readonly isInvalid: Signal<boolean> = computed(() => {
    this.controlChanged();
    return this.formControl?.invalid ?? false;
  });

  protected readonly isTouched: Signal<boolean> = computed(() => {
    this.controlChanged();
    return this.formControl?.touched ?? false;
  });

  /** Whether an error message shows under the field: the control is touched, invalid, and one of its errors has a message. */
  protected readonly messageShown: Signal<boolean> = computed(
    () =>
      this.isTouched() &&
      this.isInvalid() &&
      Object.keys(this.errors() ?? {}).some((errorKey: string) => this.hasValidation(errorKey)),
  );

  /** `id` of the error message, so the input can name it in `aria-describedby`. */
  protected readonly messageId: Signal<string> = computed(() => `${this.resolvedInputId()}-errors`);

  /**
   * What the input's `aria-describedby` lists: the app's own `describedBy`, then the error message
   * while it shows. A screen reader then reads the message when focus reaches the field.
   */
  protected readonly fieldDescribedBy: Signal<string | undefined> = computed(
    () =>
      [this.describedBy(), this.messageShown() ? this.messageId() : undefined].filter(Boolean).join(' ') || undefined,
  );

  protected get formControl(): FormControl<any> | null {
    if (this.bridge) {
      return <FormControl | null>this.bridge.host;
    }
    return this.controlName() ? <FormControl>this.formGroup.get(this.controlName()) : null;
  }

  protected get formGroup(): FormGroup {
    let formGroup: FormGroup = this.formGroupDirective.form;
    for (const group of this.parentGroups) {
      formGroup = <FormGroup>formGroup.get(group);
    }
    return formGroup;
  }

  protected get hasNotes(): boolean {
    return !!this.notes() && this.notes().length > 0;
  }

  protected get parentGroups(): string[] {
    return this.formGroupName?.path ?? [];
  }
  //#endregion

  //#region Constructor and Angular life cycle methods
  constructor() {
    super();
  }

  public ngOnInit(): void {
    // A control bound on this tag is watched by its bridge, and the FormService's per-field
    // loading is keyed by `controlName`, which such a field does not have.
    if (this.bridge) {
      return;
    }

    this.watchControl(this.formControl);

    this.formService?.fieldRefreshed
      .pipe(
        takeUntil(this.destroy$),
        filter(
          (field: { fieldName?: string; value?: any; loading?: boolean }) => field.fieldName === this.controlName(),
        ),
      )
      .subscribe((field: { fieldName?: string; value?: any; loading?: boolean }) => {
        this.loadingField.set(field.loading ?? false);
      });
  }

  // Content init rather than init: a formControlName on this tag sets its control up only after
  // this component's ngOnInit has run.
  public ngAfterContentInit(): void {
    this.bridge?.syncHost();
  }

  // The app can bind another control at any time; follow it, so the messages and the error style
  // come from the control on the tag now, not the first one.
  public ngDoCheck(): void {
    this.bridge?.syncHost();
  }
  //#endregion

  //#region Event handlers
  protected onFieldBlurred(): void {
    this.bridge?.markAsTouched();
  }
  //#endregion

  //#region Public methods
  protected hasValidation(errorKey: string): boolean {
    return Object.keys(this.validations()).indexOf(errorKey) >= 0;
  }
  //#endregion

  //#region Private methods
  private createBridge(): HostControlBridge | null {
    const ngControl: NgControl | null = inject(NgControl, { optional: true, self: true });
    if (!ngControl) {
      return null;
    }
    const bridge: HostControlBridge = new HostControlBridge(ngControl, () =>
      this.controlChanged.update((count: number) => count + 1),
    );
    inject(DestroyRef).onDestroy(() => bridge.dispose());
    return bridge;
  }

  private watchControl(control: AbstractControl | null | undefined): void {
    control?.events
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.controlChanged.update((count: number) => count + 1));

    control?.statusChanges.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.loadingField.set(false);
    });

    control?.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.loadingField.set(false);
    });
  }
  //#endregion
}
