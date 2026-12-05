import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { FormGroupComponent, FormInputGroupComponent, FormService, NumberInputComponent } from '@zambon-dev/ui/library';

/**
 * A percentage: `suffix` shows the `%`, and `min` and `max` add the `min` and `max` errors, with
 * the same keys as Angular's validators. Text that is not a number adds `numberInvalid`.
 * `lib-form-input-group` shows a message for each key listed in `validations`.
 */
@Component({
  selector: 'example-number-input-percent',
  imports: [FormGroupComponent, FormInputGroupComponent, NumberInputComponent, ReactiveFormsModule],
  providers: [FormService],
  template: `
    <form [formGroup]="form" class="p-4 max-w-xl">
      <lib-form-group label="Discount">
        <lib-form-input-group
          controlName="discount"
          label="Discount"
          [template]="discountField"
          [validations]="{
            min: 'The discount cannot be negative',
            max: 'The discount can be at most 100%',
            numberInvalid: 'Type a number',
          }"
        ></lib-form-input-group>
      </lib-form-group>

      <ng-template #discountField>
        <lib-number-input
          ariaLabel="Discount"
          formControlName="discount"
          suffix="%"
          [decimals]="1"
          [max]="100"
          [min]="0"
        ></lib-number-input>
      </ng-template>
    </form>
  `,
})
export class NumberInputPercentExample {
  protected readonly form = new FormGroup({
    discount: new FormControl<number | null>(120),
  });

  constructor() {
    // Shows the message straight away. In a real form it appears as the user leaves the field.
    this.form.markAllAsTouched();
  }
}
