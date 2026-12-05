---
title: Toast
summary: A short message in a corner of the screen that does not block the user, such as "Record saved".
entryPoint: framework
api: [ToastService, ToastComponent, ToastOptions, Toast]
storybook: framework-toast--intents
---

A toast tells the user how an action went without stopping them: "Record saved", "Export failed".
You call `ToastService` from code. The service adds its own container to the page on first use, so
no template needs a tag.

<!-- example: toast-intents -->

## Usage

```ts
import { ToastService } from '@zambon-dev/ui/framework';
```

```ts
private readonly toast = inject(ToastService);

protected save(model: Customer): void {
  this.api.save(model).subscribe({
    next: () => this.toast.success('Customer-Saved'),
    error: () => this.toast.error('Customer-SaveFailed'),
  });
}
```

`this.api`, `Customer` and the keys stand for your own service, model and translations.

The message and the title are translation keys. Text that is not a key shows as it is.

### Intents

| Intent    | Method      | Closes by itself           |
| --------- | ----------- | -------------------------- |
| `success` | `success()` | After 5 seconds            |
| `info`    | `info()`    | After 5 seconds            |
| `warning` | `warning()` | After 5 seconds            |
| `error`   | `error()`   | No, the user must close it |

Each shortcut takes the message and optional options. `show(options)` takes everything in one
object and defaults to `info`.

### Duration and closing

- `duration` sets the milliseconds before the toast closes. `0` keeps it until the user closes it.
  An error can close by itself if you give it a duration.
- Every method returns the toast's id. Pass it to `dismiss(id)` to close the toast from code.
  `dismissAll()` closes every toast.
- The countdown stops while the pointer is over the toast or focus is inside it. It goes on with the
  time it had left.

<!-- example: toast-persistent -->

### Title and params

`title` adds a bold line above the message. `params` fills the placeholders of both keys.

```ts
this.toast.success('Records-Deleted', { params: { count: 3 } });
```

<!-- example: toast-params -->

### Where toasts show

Toasts stack in the bottom-right corner, newest at the bottom. At most five show at once; a sixth
closes the oldest. On a narrow screen the stack spans the width, with a margin on each side.

## Accessibility

- The service reads each toast out through the CDK `LiveAnnouncer`: the title and the message, in
  the application's language. An error interrupts the screen reader; the other intents wait until
  it is idle. The announcer keeps one live region on the page, which screen readers watch reliably.
  Toasts shown in the same moment are read out together, so none of them is lost.
- The toast itself is not a live region, so it is not read twice. If you place a `framework-toast`
  yourself, announce it the same way.
- The close button is named by the `Toast-Close` translation key ("Close notification").
- The icon is decorative and hidden from screen readers. Put the meaning in the message.
- A toast does not take focus. Do not use one for something the user must act on; use a
  [confirm modal](./confirm-and-error-modals.md) instead.
- The entry animation is a short slide and fade. It is off when the user prefers reduced motion.

## Theming

The toast has no tokens of its own. The card uses `--color-surface-solid`, `--color-content-primary`,
`--color-line`, `--radius-control` and `--shadow-overlay`. The edge and the icon take the intent's
role colour: `--color-success`, `--color-info`, `--color-warning` or `--color-danger`. See
[Theming](../guides/design-tokens.md).
