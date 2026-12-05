import { Component, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { DateInputComponent } from '@zambon-dev/ui/library';

/**
 * With `mode="datetime"` the field has a time box next to the date. The time follows the language
 * too: `14:30` in Portuguese, `02:30 PM` in English. The form holds a local `yyyy-MM-ddTHH:mm`
 * string, the same shape as the native `datetime-local` input.
 */
@Component({
  selector: 'example-date-input-datetime',
  imports: [DateInputComponent, ReactiveFormsModule],
  template: `
    <form [formGroup]="form" class="grid max-w-sm gap-3 p-4">
      <label class="grid gap-1">
        Meeting starts
        <lib-date-input formControlName="startsAt" mode="datetime"></lib-date-input>
      </label>
      <p class="text-sm">
        Form value: <code>{{ value() ?? 'null' }}</code>
      </p>
    </form>
  `,
})
export class DateInputDatetimeExample {
  protected readonly form = new FormGroup({
    startsAt: new FormControl<string | null>('2026-12-05T14:30'),
  });

  protected readonly value: Signal<string | null> = toSignal(this.form.controls.startsAt.valueChanges, {
    initialValue: this.form.controls.startsAt.value,
  });
}
