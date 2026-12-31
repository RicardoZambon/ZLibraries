---
title: Date input
summary: A date field, or a date and time field, that shows and reads dates in the application's language.
entryPoint: library
api: [DateInputComponent, CalendarComponent]
storybook: library-form-components-date-input--primary
---

`lib-date-input` is a date field for reactive forms. It shows dates in the language the application
chose: `05/12/2026` in Portuguese, `12/05/2026` in English. The user types the date or picks it from
a calendar. The form keeps the shape the native date inputs give, so the field can replace them
without changing what the form holds.

<!-- example: date-input-overview -->

## Usage

```ts
import { DateInputComponent } from '@zambon-dev/ui/library';
```

```html
<form [formGroup]="form">
  <label>
    Due date
    <lib-date-input formControlName="dueDate"></lib-date-input>
  </label>
</form>
```

It is a form control. Use it with `formControlName`, `[formControl]` or `ngModel`.

`lib-form-input` and `lib-form-input-group` use it for `type="date"` and `type="datetime-local"`. Use
it directly when you need `min`, `max` or your own layout.

### Value

| `mode`               | Value                | Example            |
| -------------------- | -------------------- | ------------------ |
| `date` (the default) | `yyyy-MM-dd` string  | `2026-12-05`       |
| `datetime`           | `yyyy-MM-ddTHH:mm`   | `2026-12-05T14:30` |
| either               | `null` when no value | `null`             |

The date-time is local time, with no zone, like the native `datetime-local` input. The field also
accepts a `Date` as the value. It writes the string shape back only when the user changes the
value.

### Typing

The text is read when the field loses focus or the user presses Enter. The field accepts:

- The date in the language's order, with any separator: `5/12/2026`, `05-12-2026`, `05.12.2026`.
- Digits only: `05122026`, or `051226` with a two-digit year.
- A two-digit year, read as 20xx.
- An ISO date, `2026-12-05`, in any language.

In `datetime` mode the time box takes `14:30`, `1430`, `9`, `2:30 pm` or `2:30 p.m.`. An empty time
with a date means midnight.

<!-- example: date-input-datetime -->

### Limits and validation

`min` and `max` take a `Date` or a `yyyy-MM-dd` string. The calendar disables the days outside them.
The field adds these errors to its control:

| Error key     | When                              | Error value                     |
| ------------- | --------------------------------- | ------------------------------- |
| `dateInvalid` | The text is not a date or a time. | `true`                          |
| `dateMin`     | The day is before `min`.          | `{ min, actual }`, `yyyy-MM-dd` |
| `dateMax`     | The day is after `max`.           | `{ max, actual }`, `yyyy-MM-dd` |

Text that is not a date sets the value to `null` and keeps the text on screen, so the user can fix
it. `min` and `max` compare whole days, also in `datetime` mode.

To show messages, put the field in a `lib-form-input-group` through its `template` input and list
the keys in `validations`. A touched control with errors turns red.

<!-- example: date-input-validation -->

The field validates again whenever `min` or `max` changes. A range of two fields can bind the end's
`min` to the start's value:

<!-- example: date-input-range -->

### View mode

In a form view that is not being edited, the field shows its value as text instead of a disabled box.
This needs the control bound by `formControlName` and a `FormService` above it, as in a `FormView`. A
field bound by `[formControl]` or `ngModel` always stays a field.

### Language

The format follows `LocaleService`, which follows the language chosen with ngx-translate. When the
language changes, the field shows the same value in the new format. See
[Dates and numbers](../guides/internationalization.md#dates-and-numbers).

<!-- example: date-input-language -->

### Calendar

`lib-calendar` is the month grid the field opens. It can also sit on a page by itself. It takes
`selected`, `min`, `max` and `locale`, and emits `dateSelected` and `cancelled`. Month names,
weekday names and the first day of the week come from the browser's `Intl` data for the language,
so it needs no translation keys.

## Keyboard

In the field:

| Key            | Action                               |
| -------------- | ------------------------------------ |
| Alt+Down Arrow | Opens the calendar.                  |
| Enter          | Reads the typed text.                |
| Escape         | Closes the calendar when it is open. |

In the calendar:

| Key                            | Action                                   |
| ------------------------------ | ---------------------------------------- |
| Arrow keys                     | Move by one day or one week.             |
| Home, End                      | Go to the first or last day of the week. |
| Page Up, Page Down             | Go to the previous or next month.        |
| Shift+Page Up, Shift+Page Down | Go to the previous or next year.         |
| Enter, Space                   | Pick the day.                            |
| Escape                         | Close without picking.                   |

Closing the calendar returns focus to the date field.

## Accessibility

- The field renders no visible label. Wrap it in a `<label>` or set `ariaLabel`. Without either,
  its name is the placeholder, such as "dia/mês/ano".
- The date field is a combobox: `role="combobox"`, `aria-haspopup="grid"` and `aria-expanded`. Typed text that is not a date sets
  `aria-invalid`.
- `describedBy` takes the `id`s of elements that describe the field. The date and time boxes
  carry them as `aria-describedby`.
- The calendar is a `role="grid"` table. Each day is a button named with the full date, such as
  "Saturday, December 5, 2026". Today has `aria-current="date"`; the chosen day has
  `aria-selected`.
- The calendar button is a pointer shortcut. It is out of the tab order and hidden from screen
  readers, because Alt+Down does the same from the field.
- The time box in `datetime` mode is named with the word for "hour" in the application's language,
  after `ariaLabel` when you set one, such as "Starts at, hora".

## Theming

The field has no component tokens. It matches `lib-form-input`: `--color-line-strong`,
`--radius-field`, `--color-surface-solid` and `--color-focus-ring`, with `--color-danger` when
invalid. The calendar uses `--color-accent` for the chosen day and `--state-hover` on hover. Its
frame and its gap to the field come from the shared floating-surface tokens. See [Floating surfaces](../guides/design-tokens.md#floating-surfaces).

## Why not the native input

The native `<input type="date">` shows the date in the format of the browser or the operating
system. An application shown in Portuguese on an English system shows `12/05/2026`, and the user
reads 12 May. Its look and its calendar also differ between browsers, and it cannot be styled with
the theme. `lib-date-input` keeps the native value shape but takes the format from the application's
language.
