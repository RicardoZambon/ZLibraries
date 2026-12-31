---
title: Number input
summary: A number field that shows and reads numbers in the application's language, with currency, units and limits.
entryPoint: library
api: [NumberInputComponent]
storybook: library-form-components-number-input--primary
---

`lib-number-input` is a number field for reactive forms. It shows and reads numbers in the language
the application chose: `1.234,56` in Portuguese, `1,234.56` in English. The form holds a plain
`number`.

<!-- example: number-input-overview -->

## Usage

```ts
import { NumberInputComponent } from '@zambon-dev/ui/library';
```

```html
<form [formGroup]="form">
  <label>
    Weight
    <lib-number-input formControlName="weight" suffix="kg" [decimals]="3"></lib-number-input>
  </label>
</form>
```

It is a form control. Use it with `formControlName`, `[formControl]` or `ngModel`.

`lib-form-input` and `lib-form-input-group` use it for `type="number"`. Use it directly when you
need `max`, a currency, a prefix or a suffix.

### Value

The value is a `number`, or `null` when the field is empty or the text is not a number. The field
also accepts a numeric string such as `"12.5"` as the value.

The value follows the typing. When the field loses focus, a value the user typed is rounded to
`decimals`. A value set by the form is never rounded: tabbing through the field leaves it as it is,
even when it has more decimals than the field shows.

### Display

- While the field has focus it shows the number without thousands separators, to make editing
  easy, and keeps the selection: typing after Tab replaces the number. When it loses focus it shows
  them again. `grouping` set to `false` turns them off.
- `decimals` is the most digits after the separator. It defaults to `3`. `0` makes an integer
  field and shows the numeric keyboard on phones.
- `minDecimals` is the fewest digits shown, such as `2` to show `10,00`.
- `prefix` and `suffix` show text before or after the number, such as `kg` or `%`.

### Currency

`currency` takes an ISO 4217 code, such as `BRL` or `USD`. The field shows the currency symbol on
the side the language puts it, and shows the decimals the currency uses. `prefix` and `suffix` still
override the symbol. The value stays a plain number.

<!-- example: number-input-currency -->

### Typing

The field reads the language's decimal separator. Grouping separators are accepted, but only
between groups of three digits. In Portuguese `1.234,5` is 1234.5, while `1.5` is not a number:
it is not read as 15.

The decimal key of the numeric keypad types the language's decimal separator, even on a keyboard
layout where it types a dot.

### Validation

| Error key       | When                      | Error value       |
| --------------- | ------------------------- | ----------------- |
| `numberInvalid` | The text is not a number. | `true`            |
| `min`           | The value is below `min`. | `{ min, actual }` |
| `max`           | The value is above `max`. | `{ max, actual }` |

`min` and `max` use the same keys and shapes as Angular's `Validators.min` and `Validators.max`, so
existing messages keep working. Text that is not a number sets the value to `null` and stays on
screen, so the user can fix it. The field validates again whenever `min` or `max` changes.

To show messages, put the field in a `lib-form-input-group` through its `template` input and list
the keys in `validations`. A touched control with errors turns red.

<!-- example: number-input-percent -->

### View mode

In a form view that is not being edited, the field shows its value as text instead of a disabled box,
with its currency, prefix or suffix. This needs the control bound by `formControlName` and a
`FormService` above it, as in a `FormView`. A field bound by `[formControl]` or `ngModel` always stays
a field.

### Language

The format follows `LocaleService`, which follows the language chosen with ngx-translate. When the
language changes, the field shows the same value in the new format. See
[Dates and numbers](../guides/internationalization.md#dates-and-numbers).

<!-- example: date-input-language -->

## Keyboard

| Key                | Action                                  |
| ------------------ | --------------------------------------- |
| Up Arrow           | Adds `step`, which defaults to `1`.     |
| Down Arrow         | Subtracts `step`.                       |
| Keypad decimal key | Types the language's decimal separator. |

The arrow keys stay within `min` and `max`, and round to `decimals`.

## Accessibility

- The field renders no visible label. Wrap it in a `<label>` or set `ariaLabel`.
- It is a text input with `inputmode`, so phones show a numeric keyboard. It has no spin buttons.
- Typed text that is not a number sets `aria-invalid`.
- `describedBy` takes the `id`s of elements that describe the field. The input carries them as
  `aria-describedby`.
- The prefix and suffix are hidden from screen readers. When the unit matters, put it in the label,
  such as "Weight (kg)".

## Theming

The field has no component tokens. It matches `lib-form-input`: `--color-line-strong`,
`--radius-field`, `--color-surface-solid` and `--color-focus-ring`, with `--color-danger` when
invalid. See [Theming](../guides/design-tokens.md).

## Why not the native input

The native `<input type="number">` reads and shows the decimal separator of the browser, not of the
application. A user with an English browser in an application shown in Portuguese has to type
`1.5` where the screen shows `1,5`. It also shows no thousands separators, changes the value when
the user scrolls over it, and accepts text such as `1e5`. `lib-number-input` reads and shows numbers
in the application's language, and adds currency, units and grouping.
