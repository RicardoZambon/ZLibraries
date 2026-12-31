---
title: Catalog select
summary: A labelled field that picks one entry from a fixed list or from a search endpoint.
entryPoint: library
api: [CatalogSelectComponent, CatalogService]
storybook: library-form-components-catalog-select--primary
---

`lib-catalog-select` lets the user pick one entry from a catalog. The field writes two controls of
the surrounding form: the chosen value and its display text.

## Two modes

Pick the mode by where the entries come from.

| Mode            | Set              | Use it for                                    | Backend call |
| --------------- | ---------------- | --------------------------------------------- | ------------ |
| Fixed list      | `entriesList`    | An enum, Yes/No/Maybe, any list you know now. | None         |
| Search endpoint | `searchEndpoint` | A catalog too large to load, kept on the API. | A POST       |

When `searchEndpoint` is empty, the field uses `entriesList`. Set one or the other.

### Fixed list

Pass the entries in `entriesList`. The field calls no backend. Typing filters the list by text,
ignoring case and accents.

<!-- example: catalog-select-basic -->

For a short list, such as Yes/No or a couple of roles, set `searchable` to `false`. The field then
works as a plain picker: it opens on click, takes no typing and keeps its clear button. To remove the
button too, see [Always a value](#always-a-value).

<!-- example: catalog-select-short-list -->

`entriesList` takes any array. Each item's value and text are read from `valueProperty` and
`displayProperty`, by default `value` and `display`. The text may be an observable, such as a
translation from `TranslateService.get()`. A new array refreshes the dropdown.

### Search endpoint

Set `searchEndpoint` to a URL. The field POSTs `{ maxResults, criteria, filters }` to it, 500 ms
after the user stops typing, and expects `{ entries, shouldUseCriteria }` back. When the first
answer says `shouldUseCriteria: true`, the field asks for at least `minimumLengthSearch` characters
(default 3) before it searches. See [Catalog search](../guides/backend-contract.md#catalog-search)
for the contract.

`filters` is sent with every search, and a changed filter set starts the search over. `maxEntries`
caps the result count (default 100).

Once an entry is chosen, the next opening reads the entries again without the typed text. An endpoint
that asks for criteria has no full list, so there the last entries found stay.

Keep `searchable` on in this mode. An endpoint that asks for criteria returns nothing until the
user types.

<!-- example: catalog-select-remote -->

## Usage

```ts
import { CatalogSelectComponent, FormGroupComponent, FormService } from '@zambon-dev/ui/library';
```

```html
<form [formGroup]="form">
  <lib-form-group>
    <lib-catalog-select
      controlName="countryId"
      displayControlName="countryName"
      label="Country"
      [entriesList]="countries"
    ></lib-catalog-select>
  </lib-form-group>
</form>
```

```ts
protected readonly form = new FormGroup({
  countryId: new FormControl<number | null>(null),
  countryName: new FormControl<string>(''),
});

protected readonly countries = [
  { value: 1, display: 'Brazil' },
  { value: 2, display: 'Portugal' },
];
```

### What it needs

- A parent `[formGroup]` with **both** controls: `controlName` for the value and
  `displayControlName` for the text the input shows.
- A `FormService` provided by the host component, as for every form field.
- `HttpClient` (`provideHttpClient()`), even for a fixed list: the search service is always
  created, though it sends nothing.
- The translations of the `@zambon-dev/ui/framework` files, for the dropdown's status messages. See
  [Internationalization](../guides/internationalization.md).

It renders a [form input group](./form-input-group.md), so it fills one row of a
[form group](./form-group.md) and shows `validations` for the value control.

### A starting value

The input shows the display control, not the value. To open the form with an entry already chosen,
set both controls:

```ts
type: new FormControl<string | null>('date'),
typeName: new FormControl<string>('Date'),
```

<!-- example: catalog-select-enum -->

### Always a value

The clear button empties the field. Where a value must always be chosen, such as a language, set
`clearable` to `false`. The button is gone, and the user can only change one entry for another. The
form can still set the value to `null`.

### Inside a grid editor

When a `DataGridDataset` is provided around the field and `controlName` equals the dataset's key
property, entries whose value is already a loaded row are left out. This stops a multi-editor from
adding the same record twice.

### Read-only

`readOnly` blocks typing, hides the clear button and stops the dropdown opening on focus. A click
still opens it.

## Accessibility

The input follows the combobox pattern. It carries `role="combobox"`, `aria-expanded`,
`aria-autocomplete="list"` and points at the active option with `aria-activedescendant`. The list is
a `listbox` of `option` elements with `aria-selected`.

| Key        | Action                                        |
| ---------- | --------------------------------------------- |
| Arrow Down | Opens the list, then moves to the next entry. |
| Arrow Up   | Moves to the previous entry.                  |
| Enter      | Chooses the active entry.                     |
| Escape     | Closes the list, and not a dialog around it.  |
| Tab        | Closes the list.                              |

Status rows (loading, no results, type more) are announced through `aria-live`. The retry row after
a failed search is a real button. The clear button is a pointer shortcut: it is left out of the Tab
order and hidden from assistive technology.

The label is linked to the input, as in [form input group](./form-input-group.md#accessibility).

## Theming

The field has no component tokens. The dropdown takes its frame, its gap to the field, its padding
and its row corners from the shared floating-surface tokens; see [Floating surfaces](../guides/design-tokens.md#floating-surfaces). Its rows keep a
dense 2rem. An entry under the pointer uses `--state-hover`; the chosen and the keyboard-active
entries use `--state-selected`.
