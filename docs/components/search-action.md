---
title: Search action
summary: One toolbar field to find records and run actions, with grouped results, scopes and keyboard shortcuts.
entryPoint: library
api: [SearchActionComponent]
storybook: library-search-action-search-action--primary
---

`lib-search-action` is a search field for an application toolbar that also runs commands. The user
types; your app searches and hands back the results in groups, such as Records, Actions and Recent.
The component draws them, moves through them with the keyboard and tells you what was chosen.

<!-- example: search-action-overview -->

## Usage

```ts
import { SearchActionComponent } from '@zambon-dev/ui/library';
```

```html
<lib-search-action
  [groups]="groups()"
  [scopes]="scopes"
  (queryChange)="search($event)"
  (itemSelect)="open($event)"
></lib-search-action>
```

The component does not filter. On `queryChange` you get `{ query, scopeId }`; search, then set
`groups` to the answer. An empty query comes through too, when the field is cleared, so you can show
recent items and suggested actions.

`itemSelect` sends `{ item, groupId, newTab }`. `newTab` is set for Ctrl+Enter, ⌘+Enter and a
Ctrl or ⌘ click. After a choice the field closes and clears.

### Groups and items

A group has an `id`, a `label` and its `items`. Each item has an `id` and a `label`, and may have a
`description` (a second line), an `icon` (Font Awesome classes), `meta` (short text at the end, such
as "2 h ago"), a `shortcut` to display, a `kind` for your own use, `disabled` and any `data`.

- `maxPerGroup` (default 5) caps the rows of each group. Set `total` on a group to say how many
  results exist; the heading then shows how many more there are.
- Set `loading` on a group while its results are on the way. It shows placeholder rows, and the
  field announces "Searching…". Groups that are ready show at once.

<!-- example: search-action-async -->

### Scopes

`scopes` adds chips above the results, such as Records and Actions. The chosen scope comes back in
`queryChange` and in `scopeChange`; `null` means all. While a scope is on, groups show all their
rows.

A scope with a `prefix` turns on when the user types that character first. The examples use `>` for
actions, as many command palettes do. Backspace in the empty field turns the scope off again.

The chips are for the pointer and are not in the Tab order, so keyboard users switch scope with the
prefix. **Give every scope a prefix**: a scope without one cannot be reached from the keyboard.

### Narrow screens

The thresholds are viewport widths in pixels:

| Width                         | What shows                                                    |
| ----------------------------- | ------------------------------------------------------------- |
| `compactBelow` (1024) or more | The field, which widens while open.                           |
| Between the two               | An icon button. It opens the field and results in a popover.  |
| Below `sheetBelow` (768)      | An icon button. It opens a full-screen sheet with 44 px rows. |

Set a threshold to `0` to turn that step off. They are viewport widths, not the toolbar's width,
because the sheet changes what the component is, a modal dialog, and not only its layout.

### From code

`setQuery(text, scopeId?)` sets the text, as if the user had typed it, and emits `queryChange` at once:
neither the debounce nor `minChars` applies, and a query still waiting out the debounce is dropped.
Pass `scopeId` to switch scope in the same step, or `null` for all; leave it out to keep the scope.
`setScope(scopeId)` switches scope alone, as a chip does. Both emit `scopeChange` when the scope
changes.

Called from a button in a slot, both keep the results open and put focus back in the field, so the
arrow keys work at once. Called while focus is elsewhere on the page, they leave it there.

```html
<lib-search-action #search [groups]="groups()" [scopes]="scopes" (queryChange)="find($event)">
  <div searchActionEmpty>
    <lib-button intent="secondary" (click)="search.setQuery('', 'actions')">Show all actions</lib-button>
  </div>
</lib-search-action>
```

`focus()` opens the results and moves focus into the field, as the shortcut does. `close()` closes
them; `close(true)` also returns focus to where it was before the shortcut.

### Your own rows and texts

- An `<ng-template #item let-item let-query="query">` replaces the content of each row. The row
  itself, with its role, highlight and click, stays the component's.
- An element with the `searchActionEmpty` attribute replaces the no-results block.
- An element with the `searchActionFooter` attribute replaces the keyboard hints under the results.
- Buttons and links in those two slots join the field's Tab order: after the last group, Tab moves
  through them and then on to the page after the component, closing the results. Shift+Tab walks
  back to the field, and Esc there returns to the field with the text kept. In the full-screen sheet
  the focus trap takes them in page order, with the back button.
- `placeholder` and `ariaLabel` set the field's texts. `labels` sets every other text: pass only the
  keys you translate, and the rest keep their English defaults (`SEARCH_ACTION_DEFAULT_LABELS`).
  Counts are functions, so you can handle plurals.

<!-- example: search-action-custom -->

## Keyboard

| Keys                              | What happens                                                                                           |
| --------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Ctrl+K (⌘K on Apple), or `/`      | Focuses the field from anywhere. `/` does nothing inside another field.                                |
| ↑ ↓                               | Move through the results, across groups, wrapping at the ends.                                         |
| Home, End                         | First and last result.                                                                                 |
| Tab, Shift+Tab                    | Next or previous group. After the last group, Tab moves through any buttons in the slots, then leaves. |
| Enter                             | Chooses the result.                                                                                    |
| Ctrl+Enter (⌘+Enter)              | Chooses the result for a new tab.                                                                      |
| The scope prefix, first character | Turns that scope on. Backspace in the empty field turns it off.                                        |
| Esc                               | Clears the field. A second Esc closes and returns focus.                                               |

`shortcut` changes the combination, as `mod+k` or `mod+shift+f`; `mod` is ⌘ on Apple platforms and
Ctrl elsewhere. An empty string turns it off. `slashFocus` turns `/` off. Disabled rows are skipped.

## Accessibility

- The field is a `combobox` that controls a `listbox`. Each group is a `group` named by its heading,
  and each row an `option`. Focus stays in the field; the active row is its
  `aria-activedescendant`.
- A polite live region announces the number of results, "Searching…" and "No results". While the
  sheet is open, the region is inside it, so the modal dialog does not hide it.
- The matched text is bold and underlined, and the active row is filled and outlined, so neither
  rests on colour alone.
- Below `sheetBelow`, the sheet is a modal dialog that keeps focus inside. Its back button and Esc
  close it, and focus returns to the icon button.
- The field shows its shortcut, and `aria-keyshortcuts` announces it.
- Text and controls meet WCAG AA in the light and dark themes.

## Theming

The component has three tokens of its own, for its size:

| Token                        | Default   | Role                                  |
| ---------------------------- | --------- | ------------------------------------- |
| `--search-action-width`      | `27.5rem` | Width of the field at rest.           |
| `--search-action-width-open` | `35rem`   | Width of the field and results, open. |
| `--search-action-height`     | `2.25rem` | Height of the field and icon button.  |

Its colours read the role tokens: `--color-surface-solid`, `--color-line-strong`,
`--color-focus-ring` and `--state-selected` for the field and rows,
`--popover-bg` and `--shadow-overlay` for the results, and `--modal-bg` for the sheet. The results
take their frame, gap, list padding and row height from the shared floating-surface tokens; see
[Floating surfaces](../guides/design-tokens.md#floating-surfaces). The sheet does not.
