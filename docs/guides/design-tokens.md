# Theming

`@zambon-dev/ui` is themed with CSS custom properties. This page lists the tokens, says which ones
you can override, and explains the light and dark themes.

## Before you start

The tokens come from the package stylesheets. [Getting started](./getting-started.md) shows how to
add them to your build. In short:

- `@zambon-dev/ui/styles/theme.css` defines the core tokens and the dark theme.
- `@zambon-dev/ui/styles/common.scss` includes `@zambon-dev/ui/styles/variables.scss`, which
  defines the component tokens.

Without `theme.css`, every component colour resolves to nothing and the components render
transparent.

## Two kinds of token

- **Component tokens** (`--sidebar-*`, `--tabs-*`, `--group-container-title-*`, `--button-*`, `--modal-*`, `--search-action-*`,
  `--popover-*`, `--z-*`, `--app-backdrop`) style one component each. `--popover-*` and `--z-*` are
  the exception: they style every floating surface.
  They are the published contract. Override these.
- **Core tokens** name a role, such as a surface, a piece of text or a line. Component tokens
  derive from them. The core is an implementation detail and may gain or lose tokens.

## Overriding a component token

Write the override in your own global stylesheet, on `:root`, **without** a cascade layer:

```css
:root {
  --sidebar-bg: color-mix(in srgb, #1b4332 82%, transparent);
}
```

The package declares its component tokens inside `@layer tokens`. An unlayered declaration beats
any layer, so your override wins whatever the import order.

An override on `:root` holds in both themes. To give the dark theme its own value, add a second
rule:

```css
:root[data-theme='dark'] {
  --sidebar-bg: color-mix(in srgb, #0b1f14 82%, transparent);
}
```

**Exception: `--app-backdrop`.** The dark theme sets its own `--app-backdrop` on
`:root[data-theme='dark']`. That selector is more specific than `:root`, so a plain `:root`
override is lost in the dark theme. Override it in both places:

```css
:root {
  --app-backdrop: linear-gradient(160deg, #f1f5f9 0%, #cbd5e1 100%);
}

:root[data-theme='dark'] {
  --app-backdrop: linear-gradient(160deg, #0f172a 0%, #1e293b 100%);
}
```

The dark theme sets no other component token.

## Component token reference

Defaults are shown as the core token they derive from. Tokens marked _unused_ are still declared
but no component reads them.

### Sidebar

| Token                             | Default                               | Role                                                     |
| --------------------------------- | ------------------------------------- | -------------------------------------------------------- |
| `--sidebar-collapsed-width`       | `70px`                                | Width of the collapsed rail.                             |
| `--sidebar-expanded-width`        | `220px`                               | Width when expanded.                                     |
| `--sidebar-icon-collapsed-margin` | `10px`                                | Left margin of a menu icon in the collapsed rail.        |
| `--sidebar-item-height`           | `2.75rem`                             | Height of a menu row.                                    |
| `--sidebar-logo-height`           | `50px`                                | _Unused._                                                |
| `--sidebar-picture-size`          | `50px`                                | _Unused._                                                |
| `--sidebar-animation-duration`    | `var(--duration-long)`                | Duration of the expand, collapse and submenu animations. |
| `--sidebar-bg`                    | `var(--color-surface-brand)`          | Sidebar background.                                      |
| `--sidebar-nav-bg`                | 5% white                              | Background of the menu list and its loading state.       |
| `--sidebar-text`                  | `var(--color-content-on-brand)`       | Menu text and icons.                                     |
| `--sidebar-text-muted`            | `var(--color-content-on-brand-muted)` | Region headers and the footer (the app version).         |
| `--sidebar-item-hover-bg`         | `var(--state-hover-on-brand)`         | Menu row on hover.                                       |
| `--sidebar-item-selected-bg`      | `var(--state-selected-on-brand)`      | Selected menu row.                                       |
| `--sidebar-item-selected-text`    | `var(--color-content-on-accent)`      | Text of the selected menu row.                           |
| `--sidebar-accent`                | `var(--color-content-on-brand)`       | _Unused._                                                |
| `--sidebar-tree-line`             | `var(--color-line-on-brand)`          | Lines that connect a submenu to its parent.              |
| `--sidebar-focus-ring`            | `var(--color-focus-ring-on-brand)`    | Focus ring of a menu row. Drawn inside the row.          |
| `--sidebar-toggle-icon`           | `var(--color-accent)`                 | Arrow on the collapse handle.                            |
| `--sidebar-blur`                  | `var(--blur-glass)`                   | Backdrop blur behind the sidebar.                        |
| `--sidebar-shadow`                | `var(--shadow-float-strong)`          | Sidebar shadow.                                          |
| `--sidebar-radius`                | `var(--radius-surface)`               | Corner radius of the sidebar.                            |
| `--sidebar-item-radius`           | `var(--radius-control)`               | Corner radius of a menu row.                             |

### Tabs

| Token                             | Default                             | Role                                                                                                                                                                                                                            |
| --------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--tabs-item-bg`                  | `var(--color-surface-glass-weak)`   | Tab at rest.                                                                                                                                                                                                                    |
| `--tabs-item-hover-bg`            | `var(--color-surface-glass)`        | Tab and breadcrumb on hover.                                                                                                                                                                                                    |
| `--tabs-item-active-bg`           | `var(--color-surface-glass-strong)` | Active tab.                                                                                                                                                                                                                     |
| `--tabs-item-text`                | `var(--color-content-secondary)`    | Tab and breadcrumb text.                                                                                                                                                                                                        |
| `--tabs-item-active-text`         | `var(--color-content-primary)`      | Text of the active tab and current breadcrumb.                                                                                                                                                                                  |
| `--tabs-content-bg`               | `var(--color-surface-glass-strong)` | Panel that holds the views. Matches the active tab.                                                                                                                                                                             |
| `--tabs-border`                   | `var(--color-line-on-glass)`        | Borders of the tabs and breadcrumbs.                                                                                                                                                                                            |
| `--tabs-close`                    | `var(--color-content-subtle)`       | Close button icon and breadcrumb separators.                                                                                                                                                                                    |
| `--tabs-close-hover-bg`           | `var(--state-pressed)`              | Close button background on hover or focus.                                                                                                                                                                                      |
| `--tabs-close-hover`              | gray 700                            | Close button icon on hover or focus.                                                                                                                                                                                            |
| `--tabs-item-active-border`       | `transparent`                       | Colour of a line on the active tab's top and sides. Its bottom stays open. Set it to `var(--tabs-border)`, the panel's own edge, and the tab and panel draw one outline. It is drawn inside the tab, so the tab keeps its size. |
| `--tabs-item-active-border-width` | `1px`                               | Width of that line.                                                                                                                                                                                                             |
| `--tabs-blur`                     | `var(--blur-glass)`                 | Backdrop blur behind the tabs and panel.                                                                                                                                                                                        |
| `--tabs-shadow`                   | `var(--shadow-float)`               | Shadow of the tabs and panel.                                                                                                                                                                                                   |
| `--tabs-radius`                   | `var(--radius-surface)`             | Corner radius of the panel.                                                                                                                                                                                                     |
| `--tabs-item-radius`              | `var(--radius-control)`             | Corner radius of a tab.                                                                                                                                                                                                         |
| `--tabs-height`                   | `2.75rem`                           | Height of the tab strip.                                                                                                                                                                                                        |
| `--tabs-item-max-width`           | `14rem`                             | Widest a tab grows.                                                                                                                                                                                                             |
| `--tabs-item-min-width`           | `7rem`                              | Narrowest a tab shrinks before the strip starts to scroll.                                                                                                                                                                      |
| `--tabs-scroll-width`             | `1.75rem`                           | Width of the scroll buttons at each end of the strip.                                                                                                                                                                           |
| `--tabs-fade-width`               | `1.5rem`                            | Width of the fade at a scrollable edge.                                                                                                                                                                                         |

### Group container

These style the title of every `lib-group-container`, including the one a details view sits in.

| Token                                    | Default                             | Role                                                       |
| ---------------------------------------- | ----------------------------------- | ---------------------------------------------------------- |
| `--group-container-title-font-weight`    | `var(--font-weight-emphasis)` (600) | Weight of the title.                                       |
| `--group-container-title-text-transform` | `none`                              | Case of the title, for example `uppercase` or `lowercase`. |

### Buttons

These style `lib-button`.

| Token                         | Default                            | Role                                                                                         |
| ----------------------------- | ---------------------------------- | -------------------------------------------------------------------------------------------- |
| `--button-primary-pressed-bg` | `var(--color-accent-strong)`       | Primary button while pressed. The default matches its hover fill.                            |
| `--button-height`             | `2.25rem`                          | Minimum height of a button, and the side of an icon-only button.                             |
| `--button-focus-ring-offset`  | `var(--focus-ring-offset)` (`0px`) | Gap between a button and its focus ring. Use it when the ring and the button share a colour. |

### Modal

| Token           | Default                        | Role                                                                                       |
| --------------- | ------------------------------ | ------------------------------------------------------------------------------------------ |
| `--modal-bg`    | `var(--color-surface-solid)`   | Dialog background. Lets a theme set the dialog apart from the grids and panels beneath it. |
| `--modal-close` | `var(--color-content-primary)` | Close icon in the header. Shown at 60% opacity.                                            |

### Floating surfaces

Everything that opens over the page from a trigger shares one frame: ribbon button menus, the
catalog select list, the search action results, the notifications panel, the language menu, the
static dropdown, the data grid's column chooser and the date input's calendar. Set these on `:root`
and every one of them follows.

| Token                       | Default                       | Role                                                                                     |
| --------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------- |
| `--popover-bg`              | `var(--color-surface-solid)`  | Background. Toasts read it too, so a translucent value gives translucent toasts.         |
| `--popover-border`          | `1px solid var(--color-line)` | Frame border, as a `border` shorthand.                                                   |
| `--popover-radius`          | `var(--radius-control)`       | Frame corner.                                                                            |
| `--popover-shadow`          | `var(--shadow-overlay)`       | Elevation.                                                                               |
| `--popover-offset`          | `0.25rem`                     | Gap between the trigger and the surface. Read when the surface opens; use `px` or `rem`. |
| `--popover-padding`         | `0.25rem`                     | Space between the frame and its rows.                                                    |
| `--popover-item-min-height` | `2.25rem`                     | Minimum height of a menu or list row. Raise it to `2.75rem` for touch screens.           |
| `--popover-item-padding`    | `0.5rem 0.625rem`             | Padding of a menu row.                                                                   |
| `--popover-item-radius`     | `var(--radius-field)`         | Corner of a row.                                                                         |

Rows use the core states: `--state-hover` under the pointer, `--state-selected` for the chosen or
keyboard-active row, `--state-pressed` while pressed and `--opacity-disabled` when disabled. Hover
never uses the selection colour, so the chosen row stays visible.

Each surface reads the part of the frame that fits it:

| Surface               | Frame | Offset | Padding      | Row height | Row padding | Row corner |
| --------------------- | ----- | ------ | ------------ | ---------- | ----------- | ---------- |
| Ribbon button menu    | yes   | yes    | yes          | yes        | yes         | yes        |
| Catalog select list   | yes   | yes    | yes          | own, 2rem  | own         | yes        |
| Search action results | yes   | yes    | yes          | yes        | own         | yes        |
| Language menu         | yes   | yes    | yes          | yes        | own         | yes        |
| Notifications panel   | yes   | yes    | own, none    | own        | own         | own        |
| Grid column chooser   | yes   | yes    | own, 0.5rem  | own        | own         | own        |
| Date input calendar   | yes   | yes    | own, 0.75rem | days       | n/a         | own        |
| Static dropdown       | yes   | n/a    | own          | own        | own         | own        |

A choice list in a dense form, a panel with a header and the calendar keep their own inner layout.
The search action sheet on a phone fills the screen and keeps its own frame. The tooltip is an
inverted label, not a surface, and reads none of these.

### Stacking order

| Token         | Default | Role                                                                          |
| ------------- | ------- | ----------------------------------------------------------------------------- |
| `--z-modal`   | `50`    | The modal, over the page and its top bar.                                     |
| `--z-popover` | `1000`  | The panels that open inside the top bar: notifications and the language menu. |

The other floating surfaces are CDK overlays: ribbon menus, the catalog list, the search action
results, the column chooser, the calendar, tooltips and toasts. They open in the browser's top
layer, where `z-index` does not apply. They always sit above the modal and the page, and stack in
the order they opened, so a list opened from a dialog covers the dialog.

### Search action

Sizes of `lib-search-action`. Its colours read the core tokens and `--popover-bg`.

| Token                        | Default   | Role                                  |
| ---------------------------- | --------- | ------------------------------------- |
| `--search-action-width`      | `27.5rem` | Width of the field at rest.           |
| `--search-action-width-open` | `35rem`   | Width of the field and results, open. |
| `--search-action-height`     | `2.25rem` | Height of the field and icon button.  |

### Application

| Token            | Default                        | Role                                                                                      |
| ---------------- | ------------------------------ | ----------------------------------------------------------------------------------------- |
| `--app-backdrop` | Gray gradient (light and dark) | Background behind the main layout and the sign-in screen. Override per theme (see above). |

## Core tokens

The core is listed so you can use it in your own styles. Do not override it to restyle a
component: override the component token instead.

### Tailwind utilities

These tokens are declared in Tailwind's `@theme`, so each one is also a utility in your templates,
for example `bg-surface-glass`, `text-content-secondary`, `border-line`, `rounded-surface`,
`shadow-float`, `backdrop-blur-glass`, `ease-standard`, `text-body` and `font-ui`.

| Tokens                                                                                                                                                                                    | Role                                                                                                                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--color-primary-50` … `--color-primary-900`                                                                                                                                              | The raw brand ramp.                                                                                                                                                                                                                                                                                             |
| `--color-surface-brand`, `--color-surface-glass-weak`, `--color-surface-glass`, `--color-surface-glass-strong`, `--color-surface-solid`, `--color-surface-inset`, `--color-surface-scrim` | Planes. The three glass rungs let more or less of the backdrop through, and also express rest, hover and active.                                                                                                                                                                                                |
| `--color-content-primary`, `--color-content-secondary`, `--color-content-subtle`, `--color-content-on-brand`, `--color-content-on-brand-muted`, `--color-content-on-accent`               | Text and icons.                                                                                                                                                                                                                                                                                                 |
| `--color-line`, `--color-line-strong`, `--color-line-on-glass`, `--color-line-on-brand`, `--color-line-selected`                                                                          | Borders, dividers and rules.                                                                                                                                                                                                                                                                                    |
| `--color-accent`, `--color-accent-strong`, `--color-accent-weak`                                                                                                                          | The rungs of the brand ramp the components use.                                                                                                                                                                                                                                                                 |
| `--color-action-icon`                                                                                                                                                                     | Icons of ribbon buttons and their menus, through the `text-action-icon` class that is their default `color`. Defaults to `--color-primary-500`. Like `--font-display`, it is meant to be overridden.                                                                                                            |
| `--color-focus-ring`, `--color-focus-ring-on-brand`                                                                                                                                       | Focus ring colour, and the ring on the brand surface. Use the second for your own controls on `--color-surface-brand`.                                                                                                                                                                                          |
| `--color-danger`, `--color-warning`, `--color-success`, `--color-info`, each with a `-surface` variant                                                                                    | Feedback, as text and as a fill.                                                                                                                                                                                                                                                                                |
| `--radius-surface`, `--radius-control`, `--radius-field`, `--radius-nested`                                                                                                               | Corner radii. `nested` keeps a child's corners parallel to its parent's.                                                                                                                                                                                                                                        |
| `--shadow-float`, `--shadow-float-strong`, `--shadow-overlay`                                                                                                                             | Elevation.                                                                                                                                                                                                                                                                                                      |
| `--blur-glass`, `--blur-popover`                                                                                                                                                          | Backdrop blur.                                                                                                                                                                                                                                                                                                  |
| `--ease-standard`, `--ease-emphasized`                                                                                                                                                    | Easing curves.                                                                                                                                                                                                                                                                                                  |
| `--text-caption`, `--text-body`, `--text-ui`, `--text-title`, `--text-display`                                                                                                            | Font sizes by role.                                                                                                                                                                                                                                                                                             |
| `--font-weight-ui`, `--font-weight-emphasis`, `--font-weight-strong`                                                                                                                      | Font weights by role.                                                                                                                                                                                                                                                                                           |
| `--font-display`                                                                                                                                                                          | Typeface of buttons, ribbon buttons, tabs, sidebar menu rows, group container titles and the modal title. Defaults to `--font-sans`. Unlike the rest of the core, it is meant to be overridden. Fields, grids, labels and running text keep `--font-sans`. See [Changing the typeface](#changing-the-typeface). |

### `var()` only

These are plain custom properties on `:root`. They have no utilities. Read them with `var()`.

| Tokens                                                                                                        | Role                                                   |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `--state-hover`, `--state-pressed`, `--state-selected`, `--state-hover-on-brand`, `--state-selected-on-brand` | Interaction washes, mixed over whatever is underneath. |
| `--opacity-disabled`                                                                                          | Opacity of a disabled element.                         |
| `--focus-ring-width`, `--focus-ring-offset`                                                                   | Focus ring geometry.                                   |
| `--duration-instant`, `--duration-short`, `--duration-long`                                                   | Transition durations.                                  |

To use `@apply` with these utilities in a component stylesheet, reference the theme first:

```scss
@reference '@zambon-dev/ui/styles/theme.css';

.my-panel {
  @apply bg-surface-glass rounded-surface shadow-float;
}
```

### Changing the typeface

Buttons, ribbon buttons, tabs, sidebar menu rows, group container titles and the modal title read
`--font-display`. They no longer inherit the font of `body`. An application that sets its font
only on `body` sees those elements keep `--font-sans`. Set `--font-sans` to change
every face, or `--font-display` to change only those elements:

```css
:root {
  --font-sans: 'Inter', system-ui, sans-serif;
  --font-display: 'Poppins', var(--font-sans);
}
```

### Retuning the brand

To change the brand colour, override the ramp on `:root`, without a layer:

```css
:root {
  --color-primary-50: #e8f5ee;
  /* ... */
  --color-primary-900: #03140b;
}
```

The brand surface, the accent, the focus ring, the selection colours and `info` all derive from
the ramp, in both themes. The ramp lives in Tailwind's theme layer, so an unlayered override wins.

## Light and dark themes

The theme is an attribute on `<html>`:

```html
<html data-theme="dark"></html>
```

The CSS reads only this attribute, never `prefers-color-scheme`. "Follow the system" is resolved
in TypeScript and written to the attribute as `light` or `dark`.

### The theme switch

`MainLayoutComponent` always renders a theme switch in the top bar. It steps through light, dark
and system. There is no option to hide it, so an application that uses the main layout always
offers the dark theme.

Without the main layout, you can place the switch yourself: `ThemeSwitchComponent`
(`<shared-theme-switch>`) from `@zambon-dev/ui/shared`.

### Avoiding a flash of the wrong theme

`ThemeService` writes the attribute as soon as it is created, but that happens after the first
paint. Add this snippet to `index.html`, as the last element in `<head>`, so the first paint
already uses the stored choice:

```html
<script>
  (function () {
    try {
      var p = localStorage.getItem('zambon-theme') || 'light';
      if (p === 'system') p = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      document.documentElement.dataset.theme = p;
    } catch (e) {
      document.documentElement.dataset.theme = 'light';
    }
  })();
</script>
```

`'zambon-theme'` must match `THEME_STORAGE_KEY`. Leaving the snippet out does not remove the dark
theme. It only risks one frame of the wrong theme on load.

When nothing is stored and no default is set, `ThemeService` keeps whatever theme the attribute
already holds, and falls back to `light`.

### Following the operating system by default

To follow the operating system until the user picks a theme, set the default in the app config.
`ThemeService` belongs to the root injector, so the provider must be there too. In a lazy route's
or a component's providers, it is ignored without an error.

```ts
import { provideThemeDefault } from '@zambon-dev/ui/shared';

export const appConfig: ApplicationConfig = {
  providers: [provideThemeDefault('system')],
};
```

Then change the snippet's fallback to match: `localStorage.getItem('zambon-theme') || 'system'`.

- With nothing stored, the default wins over the attribute. Without it, the snippet's resolved
  `dark` would be read as the user's choice, and the theme would stop following the operating
  system.
- The default is not stored. Changing it later reaches every user who never chose.
- `provideThemeDefault` also takes `'light'` or `'dark'`.

### `ThemeService`

`ThemeService` is `providedIn: 'root'` and exported from `@zambon-dev/ui/shared`.

```ts
import { inject } from '@angular/core';
import { ThemeService } from '@zambon-dev/ui/shared';

const theme = inject(ThemeService);
theme.preference(); // 'light' | 'dark' | 'system': what the user chose
theme.resolved(); // 'light' | 'dark': what is applied now
theme.setPreference('dark');
theme.cyclePreference(); // light -> dark -> system -> light
```

| Member                 | Kind                      | Description                                                                           |
| ---------------------- | ------------------------- | ------------------------------------------------------------------------------------- |
| `preference`           | `Signal<ThemePreference>` | The user's choice, including `system`.                                                |
| `resolved`             | `Signal<ResolvedTheme>`   | The theme applied now. Follows the operating system live when the choice is `system`. |
| `setPreference(value)` | method                    | Applies a choice and stores it in `localStorage`. A blocked store is ignored.         |
| `cyclePreference()`    | method                    | Steps light, dark, system, light. The theme switch uses this.                         |

Related exports from `@zambon-dev/ui/shared`:

| Export                     | Description                                              |
| -------------------------- | -------------------------------------------------------- |
| `ThemePreference`          | `'light' \| 'dark' \| 'system'`                          |
| `ResolvedTheme`            | `'light' \| 'dark'`                                      |
| `THEME_STORAGE_KEY`        | `'zambon-theme'`, the `localStorage` key for the choice. |
| `provideThemeDefault`      | Sets the preference for a user who has not chosen one.   |
| `THEME_DEFAULT_PREFERENCE` | The token `provideThemeDefault` sets.                    |

## Reduced motion

Under `prefers-reduced-motion: reduce`, the `--duration-*` tokens drop to `1ms`. Transitions that
read them stop animating: the sidebar's expand and collapse, the colour transitions of
`lib-button` and of ribbon button labels, and the sign-in fields. The busy spinner of `lib-button`
also stops.

Other transitions use fixed durations and still animate, for example the modal, the tabs, the
ribbon button hover and the form inputs.

## References

- [Getting started](./getting-started.md): adding the stylesheets to your build.
- [Top bar configuration](./top-bar-configuration.md): what else the top bar shows.
- [theme.css](https://github.com/RicardoZambon/ZLibraries/blob/main/libs/ui/src/styles/theme.css):
  the core tokens and the dark theme.
- [variables.scss](https://github.com/RicardoZambon/ZLibraries/blob/main/libs/ui/src/styles/variables.scss):
  the component tokens.
