import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NumberInputComponent } from '@zambon-dev/ui/library';

/**
 * `currency` takes an ISO 4217 code. The field shows the symbol on the side the language puts it
 * and the decimals the currency uses. The form still holds a plain number.
 */
@Component({
  selector: 'example-number-input-currency',
  imports: [NumberInputComponent, ReactiveFormsModule],
  template: `
    <form [formGroup]="form" class="grid max-w-xs gap-3 p-4">
      <label class="grid gap-1">
        Price in reais
        <lib-number-input currency="BRL" formControlName="priceBrl"></lib-number-input>
      </label>
      <label class="grid gap-1">
        Price in euros
        <lib-number-input currency="EUR" formControlName="priceEur"></lib-number-input>
      </label>
      <label class="grid gap-1">
        Price in yen
        <lib-number-input currency="JPY" formControlName="priceJpy"></lib-number-input>
      </label>
    </form>
  `,
})
export class NumberInputCurrencyExample {
  protected readonly form = new FormGroup({
    priceBrl: new FormControl<number | null>(1499.9),
    priceEur: new FormControl<number | null>(259),
    priceJpy: new FormControl<number | null>(32000),
  });
}
