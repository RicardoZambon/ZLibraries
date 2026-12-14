---
title: Group accordion
summary: A titled section the user can fold away and open again.
entryPoint: library
api: [GroupAccordionComponent]
storybook: library-form-components-group-accordion--primary
---

`lib-group-accordion` is a section with a clickable title. Clicking the title folds the content
away; clicking again opens it. Use it to split a long form or details screen into parts the user
can hide. It starts open.

<!-- example: group-accordion-overview -->

## Usage

```ts
import { GroupAccordionComponent } from '@zambon-dev/ui/library';
```

```html
<lib-group-accordion label="Billing">
  <lib-form-group>...</lib-form-group>
</lib-group-accordion>
```

`label` is required and is shown as given. Unlike most labels in the package it is **not**
translated: pass translated text, for example through the `translate` pipe.

Each accordion opens and closes on its own. Opening one does not close the others, and there is no
input to set the state from outside.

### Columns

The content sits in columns that follow the accordion's own width, not the screen's: one column
under 636px, two from 636px and three from 960px, never more. Each direct child, such as a `lib-form-group`,
takes one cell. In a narrow pane on a wide screen the fields keep a usable width.

<!-- example: group-accordion-columns -->

Accordions are the sections that [group scroll spy](./group-scroll-spy.md) lists in its strip of
links.

## Accessibility

- The title is an `<h5>` heading with a native button inside it. The button is in the Tab order and
  toggles on Enter and Space.
- `aria-expanded` on the button reports whether the section is open.
- The `<h5>` follows the `<h4>` of [group container](./group-container.md). Check that this level
  fits the outline of your page.
- The title does not point at its content with `aria-controls`.

## Theming

The accordion has no component tokens. Its title uses `--color-content-secondary`. See
[Theming](../guides/design-tokens.md).
