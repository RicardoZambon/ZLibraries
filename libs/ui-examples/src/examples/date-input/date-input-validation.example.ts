import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DateInputComponent, FormGroupComponent, FormInputGroupComponent, FormService } from '@zambon-dev/ui/library';

/**
 * `min` and `max` limit the days the calendar offers and add the `dateMin` and `dateMax` errors.
 * Text that is not a date adds `dateInvalid`. `lib-form-input-group` shows a message for each key
 * listed in `validations`; its `template` input puts the date field in the group.
 */
@Component({
  selector: 'example-date-input-validation',
  imports: [DateInputComponent, FormGroupComponent, FormInputGroupComponent, ReactiveFormsModule],
  providers: [FormService],
  template: `
    <form [formGroup]="form" class="p-4 max-w-xl">
      <lib-form-group label="Booking">
        <lib-form-input-group
          controlName="checkIn"
          label="Check-in"
          [template]="checkInField"
          [validations]="{
            required: 'Check-in is required',
            dateInvalid: 'Type a valid date',
            dateMin: 'Check-in can be from 1 December 2026',
            dateMax: 'Check-in can be until 31 December 2026',
          }"
        ></lib-form-input-group>
      </lib-form-group>

      <ng-template #checkInField>
        <lib-date-input
          ariaLabel="Check-in"
          formControlName="checkIn"
          max="2026-12-31"
          min="2026-12-01"
        ></lib-date-input>
      </ng-template>
    </form>
  `,
})
export class DateInputValidationExample {
  protected readonly form = new FormGroup({
    checkIn: new FormControl<string | null>('2027-01-10', { validators: [Validators.required] }),
  });

  constructor() {
    // Shows the message straight away. In a real form it appears as the user leaves the field.
    this.form.markAllAsTouched();
  }
}
