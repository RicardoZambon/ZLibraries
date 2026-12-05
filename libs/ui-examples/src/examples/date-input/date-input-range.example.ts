import { Component, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { DateInputComponent, FormGroupComponent, FormInputGroupComponent, FormService } from '@zambon-dev/ui/library';

/**
 * A date range made of two fields. The end's `min` is the start's value, so the calendar of the
 * end starts at the start date. Moving the start past the end makes the end report `dateMin`
 * straight away: the field validates again whenever `min` or `max` changes.
 */
@Component({
  selector: 'example-date-input-range',
  imports: [DateInputComponent, FormGroupComponent, FormInputGroupComponent, ReactiveFormsModule],
  providers: [FormService],
  template: `
    <form [formGroup]="form" class="p-4 max-w-xl">
      <lib-form-group label="Leave">
        <lib-form-input-group controlName="start" label="From" [template]="startField"></lib-form-input-group>
        <lib-form-input-group
          controlName="end"
          label="To"
          [template]="endField"
          [validations]="{ dateMin: 'The end cannot be before the start' }"
        ></lib-form-input-group>
      </lib-form-group>

      <ng-template #startField>
        <lib-date-input ariaLabel="From" formControlName="start"></lib-date-input>
      </ng-template>
      <ng-template #endField>
        <lib-date-input ariaLabel="To" formControlName="end" [min]="start()"></lib-date-input>
      </ng-template>
    </form>
  `,
})
export class DateInputRangeExample {
  protected readonly form = new FormGroup({
    start: new FormControl<string | null>('2026-12-21'),
    end: new FormControl<string | null>('2026-12-24'),
  });

  /** The start as a signal, so the end's `min` follows it. */
  protected readonly start: Signal<string | null> = toSignal(this.form.controls.start.valueChanges, {
    initialValue: this.form.controls.start.value,
  });

  constructor() {
    // Shows the message as soon as the range is wrong. In a real form it appears as the user leaves the field.
    this.form.markAllAsTouched();
  }
}
