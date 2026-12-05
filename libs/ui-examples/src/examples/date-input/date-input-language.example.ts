import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ButtonComponent, DateInputComponent, NumberInputComponent } from '@zambon-dev/ui/library';
import { TranslateService } from '@ngx-translate/core';

/**
 * Dates and numbers follow the application's language, not the browser's. Switch the language and
 * the same values show in the other format. The form values do not change. The buttons change the
 * language of the whole page.
 */
@Component({
  selector: 'example-date-input-language',
  imports: [ButtonComponent, DateInputComponent, NumberInputComponent, ReactiveFormsModule],
  template: `
    <div class="grid max-w-sm gap-3 p-4">
      <div class="flex gap-2">
        <lib-button (click)="translate.use('en')">English</lib-button>
        <lib-button (click)="translate.use('pt')">Português</lib-button>
      </div>
      <form [formGroup]="form" class="grid gap-3">
        <label class="grid gap-1">
          Delivered at
          <lib-date-input formControlName="deliveredAt" mode="datetime"></lib-date-input>
        </label>
        <label class="grid gap-1">
          Total
          <lib-number-input currency="USD" formControlName="total"></lib-number-input>
        </label>
      </form>
    </div>
  `,
})
export class DateInputLanguageExample {
  protected readonly translate: TranslateService = inject(TranslateService);

  protected readonly form = new FormGroup({
    deliveredAt: new FormControl<string | null>('2026-12-05T14:30'),
    total: new FormControl<number | null>(1234.5),
  });
}
