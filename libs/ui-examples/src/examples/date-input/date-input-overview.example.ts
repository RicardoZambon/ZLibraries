import { Component, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { DateInputComponent } from '@zambon-dev/ui/library';

/**
 * A date field that shows and reads dates in the application's language. Type a date, or press
 * Alt+Down or the calendar button to pick one. The form holds a `yyyy-MM-dd` string.
 */
@Component({
  selector: 'example-date-input-overview',
  imports: [DateInputComponent, ReactiveFormsModule],
  template: `
    <form [formGroup]="form" class="grid max-w-xs gap-3 p-4">
      <label class="grid gap-1">
        Due date
        <lib-date-input formControlName="dueDate"></lib-date-input>
      </label>
      <p class="text-sm">
        Form value: <code>{{ value() ?? 'null' }}</code>
      </p>
    </form>
  `,
})
export class DateInputOverviewExample {
  protected readonly form = new FormGroup({
    dueDate: new FormControl<string | null>('2026-12-05'),
  });

  protected readonly value: Signal<string | null> = toSignal(this.form.controls.dueDate.valueChanges, {
    initialValue: this.form.controls.dueDate.value,
  });
}
