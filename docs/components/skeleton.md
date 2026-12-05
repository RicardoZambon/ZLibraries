---
title: Skeleton
summary: A pulsing placeholder in the outline of the content that is still loading.
entryPoint: library
api: [SkeletonComponent]
storybook: library-skeleton-skeleton--primary
---

`lib-skeleton` stands in for content while it loads. It draws lines of text, a block or a circle,
so the screen keeps its layout and does not jump when the content arrives.

<!-- example: skeleton-shapes -->

## Usage

```ts
import { SkeletonComponent } from '@zambon-dev/ui/library';
```

```html
<section [attr.aria-busy]="loading()">
  <lib-skeleton shape="circle"></lib-skeleton>
  <lib-skeleton [lines]="3"></lib-skeleton>
</section>
```

Show the skeletons while the content loads, and the content in their place once it arrives.

### Shapes and sizes

| Shape    | Draws                         | Default size                       |
| -------- | ----------------------------- | ---------------------------------- |
| `text`   | Lines of text. The default.   | Full width, lines `0.625rem` thick |
| `block`  | A rectangle, such as an image | Full width, `4rem` tall            |
| `circle` | A circle, such as an avatar   | `2.5rem` across                    |

- `lines` sets the number of text lines. When there is more than one, the last line is shorter.
- `width` and `height` take any CSS length, such as `12rem` or `50%`.
- For `text`, `height` sets the thickness of each line. For `circle`, only `width` matters: the
  circle is as tall as it is wide.

### Composing a placeholder

Build the placeholder of a card or a form from several skeletons, in the same layout as the content.

<!-- example: skeleton-card -->

The [form input group](./form-input-group.md) uses a one-line skeleton while its form loads.

## Accessibility

- The skeleton has `aria-hidden="true"`. A screen reader skips it.
- Put `aria-busy="true"` on the container that is loading, and remove it when the content arrives.
  That is what tells assistive technology the region is not ready yet.
- The pulse stops when the user asks for reduced motion. The shape stays.

## Theming

The skeleton has no component tokens of its own. In the light theme it is filled with a 35% mix of
`--color-content-subtle`, so it shows on a white card and on a grey one. In the dark theme it uses
`--color-surface-inset`. The block uses `--radius-field`. See [Theming](../guides/design-tokens.md).
