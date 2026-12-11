---
title: Form input
summary: A bare form field that edits a reactive-form control and turns into read-only text in view mode.
entryPoint: library
api: [FormInputComponent, FormService]
storybook: library-form-components-form-input--primary
---

`lib-form-input` is the field itself, without a label or messages. It edits one control of the
surrounding reactive form. When the form is disabled and not in edit mode, it shows the value as
plain text instead of an input. Use it when you build your own field layout. For the usual
label-plus-field row, use [form input group](./form-input-group.md), which wraps it.

<!-- example: form-input-basic -->

## Usage

```ts
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { FormInputComponent, FormService } from '@zambon-dev/ui/library';

@Component({
  selector: 'app-quantity',
  imports: [FormInputComponent, ReactiveFormsModule],
  providers: [FormService],
  template: `
    <form [formGroup]="form">
      <label>
        Quantity
        <lib-form-input controlName="quantity" type="number" [step]="1"></lib-form-input>
      </label>
    </form>
  `,
})
export class QuantityComponent {
  protected readonly form = new FormGroup({ quantity: new FormControl<number | null>(12) });
}
```

### What it needs

- **A parent `[formGroup]`** for `controlName` to name a control in.
- **A `FormService`** for the switch between read-only text and an input. Provide it on the host
  component, as above. In a framework form view it is already provided.

Outside a form view, such as a sign-in page, neither is needed. Bind `[formControl]`,
`formControlName` or `[(ngModel)]` on the tag itself instead of `controlName`. With the control
on the tag the field is always an input, even under a `FormService`, and a disabled control shows
a disabled input. See
[form input group](./form-input-group.md#outside-a-form-view) for the labelled version.

`controlName` names a control of that form group. Inside a `formGroupName`, the name is relative to
that nested group.

### Field types

`type` takes `textarea`, `checkbox` (drawn as a switch) or any native input type, such as `text`,
`number`, `date`, `datetime-local` or `email`.

Dates and numbers do not use the native inputs. `date` and `datetime-local` render a
[date input](./date-input.md), and `number` renders a [number input](./number-input.md). Both show
and read values in the application's language, not the browser's. The control keeps the native
shape: a `date` field stores `yyyy-MM-dd` strings, a `datetime-local` field stores
`yyyy-MM-ddTHH:mm`, and a `number` field stores a number, or `null` when cleared. For `max`, a
currency or a unit, use those components directly.

### Read-only display

The field shows an input while the form is enabled or `FormService` is in edit mode. Otherwise it
shows text. Dates and numbers follow the application's language: `05/12/2026` and `1.234,5` in
Portuguese, `12/05/2026` and `1,234.5` in English. The text changes when the language changes.

`format` overrides that. On a date it is a `DatePipe` pattern, applied in Angular's `LOCALE_ID`. On a
number it is a `DecimalPipe` digits string, such as `1.2-2`, applied in the application's language;
it also sets the decimals of the input. A checkbox shows a ticked or empty box icon.

`disabledControlName` shows another control's value in that read-only text. Use it to show a name
while the form holds an ID.

`fixedValue` shows a value that is not a form control. Leave `controlName` empty to use it. A fixed
text value is always read-only. A fixed checkbox can be toggled when `isDisabled` is `false`.

### Events

The outputs are named `blurred`, `focused`, `changed` and `inputChanged` rather than `blur`,
`focus`, `change` and `input`. An output that shared a native event name would fire your handler
twice for events that bubble.

## Accessibility

The field renders no label. Wrap it in a `<label>`, as above, or use `lib-form-input-group`. The
read-only text is a plain `<span>`, so it reads as text, not as a form control.

A touched, invalid control sets `aria-invalid="true"` on the input. `describedBy` takes the `id`s
of the elements that describe the field, such as your error message or help text, and the input
carries them as `aria-describedby`. `lib-form-input-group` sets it to its own message.

The switch shows the fields' focus ring when it gets keyboard focus. The ring follows
`--focus-ring-width`, `--focus-ring-offset` and `--color-focus-ring`, with a 2px gap so it stays
visible around a checked switch.

## Theming

The field has no component tokens. Inputs read `--color-line-strong`, `--radius-field` and
`--color-focus-ring`. A touched, invalid control, or a field with `invalid` set, turns
`--color-danger`. The switch uses `--color-accent` and `--color-surface-solid`. See
[Theming](../guides/design-tokens.md).
