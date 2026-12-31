import { computed, DestroyRef, inject, Injector, Signal, signal, WritableSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControlName, FormGroup, NgControl } from '@angular/forms';
import { FormService } from '../services/form.service';

/**
 * Tells a form control that draws its own field whether its form is in view mode, so it can show its
 * value as text, as `lib-form-input` does. Create it in an injection context, then call `connect()`
 * from `ngOnInit`.
 *
 * Only a control bound by `formControlName` counts. One bound on its own, by `[formControl]` or
 * `ngModel`, does not belong to the view around it, so it stays a field.
 */
export class FormViewMode {
  /** Whether the form is disabled and the `FormService` around it is not editing. */
  public readonly isActive: Signal<boolean> = computed(() => {
    this.formChanged();
    // Read every time, so the edit mode stays tracked while the form is enabled.
    const isEditMode: boolean = this.formService?.isEditMode ?? true;
    return !isEditMode && !!this.form()?.disabled;
  });

  private readonly destroyRef: DestroyRef = inject(DestroyRef);
  private readonly formService: FormService | null = inject(FormService, { optional: true });
  private readonly injector: Injector = inject(Injector);

  private readonly form: WritableSignal<FormGroup | undefined> = signal(undefined);
  /** Bumped on every event of the form: whether a FormGroup is disabled is not a signal. */
  private readonly formChanged: WritableSignal<number> = signal(0);

  /** Finds the form. Not done on creation: the control's directive needs this component first. */
  public connect(): void {
    if (!this.formService) {
      return;
    }

    const control: NgControl | null = this.injector.get(NgControl, null, { optional: true, self: true });
    if (!(control instanceof FormControlName)) {
      return;
    }

    const form: FormGroup | undefined = control.formDirective?.form;
    this.form.set(form);
    form?.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.formChanged.update((count: number) => count + 1));
  }
}
