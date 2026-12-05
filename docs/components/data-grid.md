---
title: Data grid
summary: A virtual-scrolling grid whose columns, rows, paging and selection live in a dataset you provide.
entryPoint: library
api: [DataGridComponent, DataGridDataset, DataGridConfigsProvider, GridConfigsProvider]
storybook: library-data-grid-data-grid--primary
---

`lib-data-grid` shows rows from your API in a scrolling grid. It loads the next block of rows as
the user scrolls, and shows loading, empty and error messages. The grid itself holds no data. A
`DataGridDataset` subclass, provided around it, defines the columns, loads the rows and keeps the
selection. The [action buttons](./action-buttons.md) work with the same dataset.

<!-- example: data-grid-basic -->

## Usage

Subclass `DataGridDataset`, declare the columns and implement `getData`:

```ts
import { Component, inject, Injectable } from '@angular/core';
import { DataGridComponent, DataGridDataset, IGridColumn, IListParameters } from '@zambon-dev/ui/library';
import { Observable } from 'rxjs';

@Injectable()
class CustomersDataset extends DataGridDataset {
  private readonly api = inject(CustomersApi);

  public override columns: IGridColumn[] = [
    { field: 'name', headerName: 'Customers-Name', size: 'minmax(12rem, 1fr)' },
    { field: 'city', headerName: 'Customers-City', size: '10rem' },
  ];

  public getData(parameters: IListParameters): Observable<Customer[]> {
    return this.api.list(parameters);
  }
}

@Component({
  selector: 'app-customers',
  imports: [DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: CustomersDataset }],
  template: `<div class="h-96"><lib-data-grid></lib-data-grid></div>`,
})
export class CustomersComponent {}
```

`CustomersApi` and `Customer` stand for your own service and model.

### What it needs

- A `DataGridDataset` subclass, provided on the host component or above.
- A `GridConfigsProvider` at the application root. Use `DataGridConfigsProvider` for English
  messages, or `FrameworkGridConfigsProvider` from `@zambon-dev/ui/framework` for messages as
  translation keys. See
  [Providers for library components](../guides/getting-started.md#providers-for-library-components).
- Translations (`provideTranslateService`) and the router (`provideRouter`).
- A height from its parent. The grid fills it and scrolls inside.

### Columns

Each `IGridColumn` names a row `field`, a `headerName` (a translation key) and a CSS grid track
`size`. The default size is `minmax(0, 1fr)`. Give a column a `template` to render its cells
yourself; the template receives `rowData` and `column`. `customClass` adds a class to its cells.

A `field` may be a dot path, such as `customer.name`. When a step on the way is `null`, the cell is
empty.

### Column types

Give a column a `type` and the grid formats its values in the application's language. It follows
the language the user picks, not the operating system's, and changes when the language changes.
A column without a type shows the value as it is. A column with a `template` uses the template;
`type` then does nothing.

<!-- example: data-grid-typed-columns -->

| Type       | Shows                                                      | Default alignment |
| ---------- | ---------------------------------------------------------- | ----------------- |
| `text`     | The value as it is.                                        | Start             |
| `number`   | Grouped digits, up to 2 decimals: `1.234,5` in Portuguese. | End               |
| `currency` | An amount in `currency`: `R$ 1.234,50`.                    | End               |
| `percent`  | A ratio as a percentage: `0.15` shows `15%`.               | End               |
| `date`     | A short date: `05/12/2026` in Portuguese.                  | Start             |
| `datetime` | A short date and the time: `05/12/2026 14:30`.             | Start             |
| `boolean`  | A check icon for true, nothing for false.                  | Center            |
| `enum`     | The translated `enumValues` entry for the value.           | Start             |
| `badge`    | The same text as `enum`, in a [badge](./badge.md).         | Start             |

The props that go with them:

| Prop                    | For                             | What it does                                                                                            |
| ----------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `decimals`              | `number`, `currency`, `percent` | Most digits after the decimal separator.                                                                |
| `minDecimals`           | `number`, `currency`, `percent` | Fewest digits after the decimal separator.                                                              |
| `currency`              | `currency`                      | ISO 4217 code, such as `BRL`. Without it the amount shows with two decimals and no symbol.              |
| `utc`                   | `date`, `datetime`              | The value is UTC without a zone marker, as the API sends it. The cell shows it in the user's time zone. |
| `enumValues`            | `enum`, `badge`                 | A translation key per value. A value not listed shows as it is.                                         |
| `badgeIntents`          | `badge`                         | The badge intent per value. Values not listed are `neutral`.                                            |
| `trueText`, `falseText` | `boolean`                       | Text for screen readers, hidden on screen. A translation key or plain text.                             |
| `align`                 | Any                             | `start`, `center` or `end`. The header follows the cells.                                               |

Empty values (`null`, `undefined`, `''`) show an empty cell. A value the type cannot read, such as
text in a number column, shows as it is.

A boolean cell always gives screen readers a text. Without `trueText` and `falseText` it uses the
grid settings `booleanTrueText` and `booleanFalseText`: "Yes" and "No" in the library, the
`Grid-Yes` and `Grid-No` keys with the framework's provider. Set the column's own texts when a plain
yes or no is not clear enough. On screen, a false value and an empty one both show no check.

In a `utc` column, a date with no time, such as `2026-12-05`, is a calendar day and is not shifted.

### Loading and paging

`getData(parameters)` receives `startRow`, `endRow` and `filters`. It returns an array of rows, or
`{ items, totalRows }`. A block shorter than the block size marks the end of the data. See
[List parameters](../guides/backend-contract.md#list-parameters).

Each row needs an `id`. Selection and the Open and Delete buttons read it.

The grid loads its first block when it starts. Set `lazyLoadRows` to wait instead, for example until
the user searches; the grid shows the `messageOnLazyLoad` text until then. Call `refresh()` on the
dataset to reload, or `setFilters(filters)` to reload with new filters.

### Settings per grid

The dataset copies the provider's settings into `this.configs` when it is built. Change them in the
subclass constructor:

```ts
constructor() {
  super();
  this.configs = { ...this.configs, multiSelect: true, rowHeight: 56 };
}
```

| Setting             | What it does                                                             |
| ------------------- | ------------------------------------------------------------------------ |
| `rowHeight`         | Row height in pixels. Every row has the same height.                     |
| `rowsToDisplay`     | How many rows the grid is at least tall, while it has that many.         |
| `multiSelect`       | Adds a checkbox column for selecting several rows.                       |
| `selectOnClick`     | In a multi-select grid, whether clicking a row ticks it. Default `true`. |
| `selectAllText`     | Accessible name of the select-all checkbox. See [Selection](#selection). |
| `selectRowText`     | Accessible name of each row's checkbox. See [Selection](#selection).     |
| `openOnDoubleClick` | Whether a double click opens the record in a list view. Default `true`.  |
| `hideColumnHeaders` | Hides the header row.                                                    |
| `hideBorders`       | Drops the outline and rounded corner, for a grid inside its own card.    |
| `showTotalRows`     | Shows the total number of records under the rows. Default `false`.       |
| `totalRowsText`     | The total's text, with a `{{ count }}` placeholder. See below.           |
| `totalRowText`      | The same text for a total of exactly 1.                                  |
| `booleanTrueText`   | Screen-reader text of a true boolean cell. Default "Yes".                |
| `booleanFalseText`  | Screen-reader text of a false boolean cell. Default "No".                |

The total shows only when `getData` returns `{ items, totalRows }`. A plain array has no total, so
nothing shows. The count is formatted in the application's language. `totalRowsText` and
`totalRowText` are translation keys or plain text. The library defaults are `{{ count }} records`
and `{{ count }} record`; the framework's provider uses the `Grid-TotalRows` and `Grid-TotalRow`
keys.

The status texts are `messageOnEmpty`, `messageOnFailed`, `messageOnLazyLoad` and
`loadingDisplayText`. They go through the translation pipe, so they may be keys or plain text. The
library defaults are plain English; the framework's provider uses the `Grid-Message-*` keys.

A failed load shows `messageOnFailed`, the first load included. Call `refresh()` to try again.

<!-- example: data-grid-load-failure -->

`recordBlockSize`, the block size, is read from the provider, not from the dataset. To change it,
subclass the provider.

<!-- example: data-grid-multi-select -->

### Toolbar

Set `showButtons` and project content with the `buttons` attribute. It shows in a bar above the
header, and the grid drops its own border.

<!-- example: data-grid-toolbar -->

<!-- example: data-grid-child-list -->

### Selection

The dataset keeps the selection by row key: `selectedRowKeys`, `selectRow(key)`, `deselectRow(key)`,
`clearSelection()` and `getSelectedRowsData()`. It emits `selectedRowsChanged` on every change.
`getRowID(key)` reads the row's `id`.

A multi-select grid has a checkbox in the header. It is ticked when every loaded row is selected,
mixed when some are, and clear when none are. Clicking it selects every loaded row, or clears the
selection when all are already selected. `selectedRowsChanged` announces the change as usual.

Select all covers the **loaded rows** only. With paged loading, rows the grid has not loaded yet
are not selected, and they come in unselected as the user scrolls.

The header checkbox is named by `selectAllText` and each row's checkbox by `selectRowText`. They
are translation keys or plain text. The library defaults are `Select all rows` and `Select row`;
the framework's provider uses the `Grid-SelectAll` and `Grid-SelectRow` keys.

## Row actions

A column with `type: 'actions'` shows a small icon button per action in each row. Use it for
actions on one row, such as edit or delete.

<!-- example: data-grid-row-actions -->

```ts
public override columns: IGridColumn[] = [
  { field: 'name', headerName: 'Contracts-Name' },
  {
    field: '',
    headerName: '',
    type: 'actions',
    actions: [
      { icon: 'fa-solid fa-pen', label: 'Contracts-Edit', handler: (row: Contract) => this.edit(row) },
      {
        icon: 'fa-solid fa-trash',
        label: 'Contracts-Delete',
        intent: 'danger',
        handler: (row: Contract) => this.delete(row),
        visible: (row: Contract) => !row.locked,
      },
    ],
  },
];
```

Each `IGridRowAction` has:

| Prop       | What it does                                                                     |
| ---------- | -------------------------------------------------------------------------------- |
| `icon`     | Font Awesome classes of the icon, such as `fa-solid fa-pen`.                     |
| `label`    | A translation key or plain text. It is the button's accessible name and tooltip. |
| `handler`  | Runs on a click, with the row's data.                                            |
| `intent`   | `danger` colours the icon with `--color-danger`. Default `default`.              |
| `visible`  | Hides the button in rows where it returns `false`.                               |
| `disabled` | Disables the button in rows where it returns `true`.                             |

A click on an action runs only its handler. It does not focus, select or open the row. A disabled
grid disables every action. The column is as wide as its buttons and sits at the end of the row,
unless you set `size` or `align`. `field` and `headerName` may be empty.

## Opening a record

A double click on a row emits `rowActivated` on the dataset, with the row's data. A disabled grid
emits nothing.

In the framework's list views, the Open button (`framework-button-open-record`) listens to it. A
double click opens the record the way the button does, with the same `rootPath` and
`elementPath`, so a screen with an Open button gets it with no change. Nothing opens when the
button is disabled, hidden or not allowed for the user. A screen without an Open button opens
nothing; subscribe to `rowActivated` yourself to act on it.

A button or link in a column `template` of your own gets the double click too, unless it stops
it: add `(dblclick)="$event.stopPropagation()"` to it. The row checkbox and the actions column
already do.

Set `openOnDoubleClick: false` in the grid's configs to turn it off:

```ts
constructor() {
  super();
  this.configs = { ...this.configs, openOnDoubleClick: false };
}
```

There is no keyboard way to activate a row yet. Keep the Open button for keyboard users.

## Accessibility

The grid does not expose ARIA grid or table roles yet. Assistive technology reads it as plain text
in a scrolling region.

- In a multi-select grid, each row's checkbox and the select-all checkbox are native, focusable
  checkboxes and toggle with Space. Their names come from `selectRowText` and `selectAllText`.
- Row action buttons are native buttons, named by their `label`, which also shows as a tooltip.
- Opening a row by double click works only with a pointer.
- Focusing or selecting a row by clicking it works only with a pointer.
- Rows outside the scrolled view are not in the page, because of virtual scrolling.

If keyboard users must act on single rows, offer the action in another way as well, for example
through a multi-select checkbox and a toolbar button.

## Theming

The grid has no component tokens. It reads `--color-surface-solid`, `--color-line` and
`--color-line-strong` for its frame and header, `--state-hover` for the row under the pointer and
`--state-selected` with `--color-line-selected` for selected rows. Row action buttons use
`--color-content-secondary`, `--state-hover` on hover, `--color-danger` for `danger`, and
`--color-focus-ring` for the keyboard focus ring. Its corner radius is
`--surface-radius`, which falls back to `0.5rem`. See [Theming](../guides/design-tokens.md).
