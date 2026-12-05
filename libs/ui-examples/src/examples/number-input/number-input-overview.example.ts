import { Component, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NumberInputComponent } from '@zambon-dev/ui/library';
import { map } from 'rxjs';

/**
 * Number fields in the application's language. `decimals` caps the digits after the separator,
 * and the value is rounded to it when the field loses focus. `decimals` of `0` makes an integer
 * field. While a field has focus it drops the thousands separators, to make editing easy.
 */
@Component({
  selector: 'example-number-input-overview',
  imports: [NumberInputComponent, ReactiveFormsModule],
  template: `
    <form [formGroup]="form" class="grid max-w-xs gap-3 p-4">
      <label class="grid gap-1">
        Quantity
        <lib-number-input formControlName="quantity" [decimals]="0"></lib-number-input>
      </label>
      <label class="grid gap-1">
        Weight
        <lib-number-input formControlName="weight" suffix="kg" [decimals]="3" [step]="0.5"></lib-number-input>
      </label>
      <p class="text-sm">
        Form value: <code>{{ value() }}</code>
      </p>
    </form>
  `,
})
export class NumberInputOverviewExample {
  protected readonly form = new FormGroup({
    quantity: new FormControl<number | null>(1200),
    weight: new FormControl<number | null>(1234.5),
  });

  protected readonly value: Signal<string> = toSignal(
    this.form.valueChanges.pipe(map(() => JSON.stringify(this.form.getRawValue()))),
    { initialValue: JSON.stringify(this.form.getRawValue()) },
  );
}
