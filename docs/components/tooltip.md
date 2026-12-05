---
title: Tooltip
summary: A themed hint that shows on hover and on keyboard focus, with a translation key or plain text.
entryPoint: library
api: [TooltipDirective, TooltipPosition]
storybook: library-tooltip-tooltip--overview
---

`libTooltip` shows a short hint next to an element. It shows on hover, on keyboard focus and on a
long press. It follows the theme, and its text can be a translation key.

<!-- example: tooltip-overview -->

## Usage

```ts
import { TooltipDirective } from '@zambon-dev/ui/library';
```

```html
<lib-button icon="fa-solid fa-rotate" ariaLabel="Refresh" libTooltip="Load the list again"></lib-button>
```

Put the directive on any element. The value is a translation key or plain text. Plain text shows
as given, because the translator returns an unknown key unchanged. An empty value shows nothing.

### When to use it instead of `title`

Prefer `libTooltip` over the native `title` attribute. `title` shows after a long pause and cannot
be styled, so it ignores the theme. It never shows on keyboard focus and does nothing on touch.

Keep `title` off an element that has a tooltip, or the browser shows both.

### Position

`tooltipPosition` sets the preferred side: `top` (the default), `bottom`, `start` or `end`. `start`
and `end` follow the text direction. When the preferred side has no room, the tooltip flips to the
opposite side, then to the other axis.

<!-- example: tooltip-positions -->

### Delay and disabling

- `tooltipDelay` is the wait, in milliseconds, between hover or focus and the tooltip. It defaults
  to `300`, so moving the pointer across a toolbar does not flash every hint.
- `tooltipDisabled` stops the tooltip from showing and hides it if it is open.

<!-- example: tooltip-translation -->

### Touch

On a touch screen, press and hold the element for half a second to show the tooltip. It hides a
moment after the finger lifts. A plain tap does not show it, so a tap on a button only runs the
action. Do not put information only in a tooltip that a touch user must read.

## Accessibility

- The tooltip has `role="tooltip"`.
- While it is open, the element's `aria-describedby` points at it, so a screen reader reads the hint
  after the element's name. On a wrapper such as `lib-button`, the inner native button gets the
  attribute. Any ids already in `aria-describedby` are kept and restored when the tooltip hides.
- Escape hides it. The pointer can move onto the tooltip without closing it. It stays open until
  the pointer and the focus leave. This follows WCAG 1.4.13, content on hover or focus.
- A tooltip describes a control. It does not name it. An icon-only `lib-button` still needs
  `ariaLabel`.
- Keep the text short. The tooltip wraps long text, but it is a hint, not a place for instructions.

## Theming

The tooltip has no component tokens of its own. It swaps two core role tokens: the fill is
`--color-content-primary` and the text is `--color-surface-solid`. So it is dark in the light theme
and light in the dark theme. It also reads `--radius-field`, `--shadow-overlay`, `--text-caption`
and `--duration-instant`. It fades in, and the fade is off when the user prefers reduced motion. See
[Theming](../guides/design-tokens.md).
