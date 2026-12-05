---
title: Badge
summary: A small coloured label for a status, such as Active or Pending, in a grid cell or a details view.
entryPoint: library
api: [BadgeComponent]
storybook: library-badge-badge--primary
---

`lib-badge` shows a short status next to a record, such as "Active" or "Pending". You say what the
status means with an intent, and the theme picks the colour. It is a label, not a control: it takes
no clicks and no focus.

<!-- example: badge-intents -->

## Usage

```ts
import { BadgeComponent } from '@zambon-dev/ui/library';
```

```html
<lib-badge intent="success">Active</lib-badge>
<lib-badge intent="warning" icon="fa-solid fa-clock">Pending</lib-badge>
<lib-badge intent="danger" [dot]="true">Blocked</lib-badge>
```

The text is the projected content. Keep it to one or two words. A long text is cut with an ellipsis
when the badge has no room.

### Intents

| Intent    | Use it for                                              |
| --------- | ------------------------------------------------------- |
| `neutral` | A status with no judgement, such as Draft. The default. |
| `success` | A good or finished state, such as Paid.                 |
| `warning` | A state that needs attention, such as Pending.          |
| `danger`  | A failed or blocked state, such as Cancelled.           |
| `info`    | A state in progress, such as In review.                 |
| `accent`  | Something to notice in the brand colour, such as New.   |

### Icon and dot

`icon` takes full Font Awesome classes, style prefix included. `dot` adds a small dot in the intent
colour before the text. Use one or the other; both together are noisy.

### In a grid

A badge fits in a grid cell or any row. Map each status value to an intent once, and bind it.

<!-- example: badge-in-rows -->

## Accessibility

- The text carries the meaning. The colour, the icon and the dot only support it, so a reader who
  cannot tell the colours apart loses nothing. Do not use a badge with no text.
- The icon and the dot are hidden from screen readers.
- Text and fill pass the 4.5:1 contrast ratio for every intent, in the light and the dark theme.

## Theming

The badge has no component tokens of its own. Each coloured intent reads one role token:
`--color-success`, `--color-warning`, `--color-danger`, `--color-info` or `--color-accent`. The fill
is a faint wash of that colour; the text is the same colour mixed with `--color-content-primary`, so
it stays readable on the wash in both themes. `neutral` has no role colour: it uses
`--color-surface-inset`, `--color-line` and `--color-content-secondary`. See
[Theming](../guides/design-tokens.md).

In the dark theme `info` and `accent` resolve to the same colour.
