---
title: Form input group
summary: A labelled form field with validation messages, notes and a loading placeholder.
entryPoint: library
api: [FormInputGroupComponent]
storybook: library-form-components-form-input-group--primary
---

`lib-form-input-group` is the standard row of a form: a label, a [form input](./form-input.md), the
validation messages for its control and an optional note. While the field or the whole form is
loading, it shows a placeholder bar instead.

<!-- example: form-input-group-basic -->

## Usage

```ts
import { FormGroupComponent, FormInputGroupComponent, FormService } from '@zambon-dev/ui/library';
```

```html
<form [formGroup]="form">
  <lib-form-group label="Customer">
    <lib-form-input-group
      controlName="name"
      label="Name"
      notes="As printed on invoices"
      [validations]="{ required: 'Name is required' }"
    ></lib-form-input-group>
  </lib-form-group>
</form>
```

Inside a form view it needs a parent `[formGroup]` and a `FormService` provided by the host
component. Place it inside a [form group](./form-group.md): it fills one row of that group's
two-column grid.

### Outside a form view

On a page that is not a form view, such as a sign-in page, bind the control on the tag itself
with `[formControl]`, `formControlName` or `[(ngModel)]`, and leave `controlName` out. No
`FormService` is needed.

```html
<lib-form-input-group
  label="Password"
  type="password"
  [formControl]="password"
  [validations]="{ required: 'Enter your password' }"
></lib-form-input-group>
```

With the control on the tag, the field is always an input, never read-only text, and its disabled
state comes from the control. This holds inside a details view too, or anywhere else a
`FormService` sits above the field. The label, the validation messages and the error style work
as in a form view, and follow the control if you bind another one. `controlName` inside a
`[formGroup]` also works without a `FormService`.

<!-- example: form-input-group-standalone -->

`label`, `notes` and the messages in `validations` are translation keys. A key with no translation
shows as written.

<!-- example: form-input-group-types -->

### Validation messages

`validations` maps a validator's error key to its message. A message shows once the control is
touched and has that error. Errors with no entry in the map show nothing.

The messages follow the control, wherever the change comes from. A save that marks every control
as touched shows the required messages at once. Errors the server returns, set through
`FormService.setValidationErrorsFromHttpResponse()`, show under their fields too. See
[Validation messages on fields](../guides/building-views.md#validation-messages-on-fields).

<!-- example: form-input-group-validation -->

### Loading

The placeholder shows while `FormService.loading` is on and no model has been loaded yet. It also
shows for one field after `FormService.beginFieldLoading(name)`. It goes away when the control's
value or status next changes, or when you call `FormService.setFieldValue(name, value)`.

### Your own field

Pass a `TemplateRef` to `template` to render your own control in place of `lib-form-input`. The
label, messages and notes stay. `lib-catalog-select` is built this way. Use it to place a
[date input](./date-input.md) or a [number input](./number-input.md) with `min`, `max`, a currency
or a unit, and list their error keys in `validations`.

`type="date"`, `datetime-local` and `number` already use those components, so dates and numbers
show in the application's language. See [form input](./form-input.md#field-types).

Set `showLabel` to `false` to drop the label column and let the field span both columns.

## Accessibility

The label is a `<label>` element linked to the input: a click on it focuses the field, and screen
readers announce it. The group generates the shared id. Set `inputId` to choose it. A custom
`template` must put that id on its own input, or the label names nothing.

Once a field is touched and invalid, its input gets `aria-invalid="true"`. While a validation
message shows, the input names it in `aria-describedby`, so a screen reader reads the message when
focus reaches the field. This works in a form view and with the control on the tag.

To link a help text of your own, pass its `id` in `describedBy`. The input lists it first, then
the message while that shows.

## Theming

The group has no component tokens. The label uses `--color-content-secondary` and
`--text-caption`, messages use `--color-danger`, and the loading bar is a
[skeleton](./skeleton.md), with its colours. See [Theming](../guides/design-tokens.md).
