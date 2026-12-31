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

The orders screen below puts most of it together: 500 orders loaded a block at a time, actions and
a filter in the ribbon, search, typed columns, row actions, multi-select, the column chooser and
resizable columns. The sections after it take each part on its own. Every example on this page reads the same
demo orders from a small fake API, shown in the `demo-orders.ts` tab of the orders screen.

<!-- example: data-grid-overview -->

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

The same shape with the demo orders. Scroll down: the next block loads on the way.

<!-- example: data-grid-basic -->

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

### Custom cells

A template lives in the host component, and the dataset is created before it. Mark the
`@ViewChild` `static: true`, so the template is ready in `ngOnInit`, and put it on the column there,
before the grid draws its first row:

```ts
@ViewChild('customerCell', { static: true }) private readonly customerCell!: TemplateRef<unknown>;

public ngOnInit(): void {
  this.dataset.columns = this.dataset.columns.map((column: IGridColumn) =>
    column.field === 'customer.name' ? { ...column, template: this.customerCell } : column,
  );
}
```

Read the row in the template with `let-order="rowData"`. A template cell still gets the column's
`customClass`. Ctrl+C copies the column's `field`, formatted by its `type`, not what the template
draws.

<!-- example: data-grid-custom-cells -->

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

The grid draws only the rows in view, so a long list stays fast. It asks for the next block when
the user scrolls near the end of what is loaded, and shows `loadingDisplayText` until it arrives.

<!-- example: data-grid-large-data -->

The grid loads its first block when it starts. Set `lazyLoadRows` to wait instead, for example until
the user searches; the grid shows the `messageOnLazyLoad` text until then. Call `refresh()` on the
dataset to reload, or `setFilters(filters)` to reload with new filters.

### Filtering

Put the filters behind the `framework-button-filters` button in the ribbon, not above the grid or in
its toolbar, so that every list in every application filters the same way. The button opens your
fields in a modal, applies them to the dataset and shows a Clear button while a filter is on. See
[Filters](./action-buttons.md#filters). For one free-text box, use the quick search below.

The button calls `setFilters(filters)` on the dataset. The grid clears its rows and selection and
loads again from the first block, with the filters in `parameters.filters`. Your API applies them
and returns the matching block and total. Code that sets a filter itself, such as a default one,
calls the same method and leaves out empty values.

<!-- example: data-grid-filtering -->

In an application, give each list a filter component that extends `FiltersBase`:

```ts
import { Component } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ButtonFiltersComponent } from '@zambon-dev/ui/framework';
import { FormGroupComponent, FormInputGroupComponent } from '@zambon-dev/ui/library';
import { FiltersBase } from '@zambon-dev/ui/shared';

@Component({
  selector: 'app-customers-filter',
  imports: [ButtonFiltersComponent, FormGroupComponent, FormInputGroupComponent, ReactiveFormsModule],
  template: `
    <framework-button-filters modalSize="xl" modalTitle="Customers-Filters-Title" [formGroup]="filterForm">
      <lib-form-group>
        <lib-form-input-group controlName="name" label="Customers-Name" [maxLength]="200"></lib-form-input-group>
      </lib-form-group>
    </framework-button-filters>
  `,
})
export class CustomersFilterComponent extends FiltersBase {
  protected formSetup(): FormGroup {
    return this.formBuilder.group({ name: [null] });
  }
}
```

Place it in the page's ribbon, in the same group as another button. A group does not see the button
inside your component, and a group with no visible button is hidden:

```html
<lib-ribbon-group [label]="'RibbonGroup-General' | translate">
  <app-customers-filter></app-customers-filter>
  <framework-button-refresh></framework-button-refresh>
</lib-ribbon-group>
```

### Sorting and quick search

Both are settings, and both are done by the API. The grid only says what the user asked for:

- **`sortable: true`** makes each heading a button. A click sorts by the column ascending, a second
  click descending, a third no longer. One column sorts at a time. `getData` receives
  `sort: { [field]: 'asc' | 'desc' }`, and nothing while the grid is not sorted.
- **`quickSearch: true`** adds a search box at the end of the toolbar. Once typing pauses, or on
  Enter, the grid reloads and `getData` receives `search`, the trimmed text, and nothing when it
  is empty.

Either change reloads from the first block, and keeps the filters. A grid that waits for its first
load, such as one with `lazyLoadRows`, keeps them for that load. A request still in flight is
dropped, so its answer never replaces the new one.

The API sorts by the field names of its list model, which are flat. A column sorts by its `field`
with the dot path flattened: `customer.name` sorts by `customerName`. Set `sortField` when the
API names the field otherwise, and `sortable: false` on a column the API cannot sort, such as one
filled in after the query or one that shows text for a number. An `actions` column never sorts.
The dataset holds the current `sort` and `search`, and `setSort(sort)` and `setSearch(text)`
change them from code.

ZWebAPI's list helpers apply both from the release that adds them,
[RicardoZambon/ZWebAPI#35](https://github.com/RicardoZambon/ZWebAPI/pull/35). With it, an application writes nothing for sorting and
marks the searched properties of its list model with `[QuickSearch]`. See
[List parameters](../guides/backend-contract.md#list-parameters).

<!-- example: data-grid-sorting-and-search -->

The sortable headings carry `aria-sort`, so screen readers say how the grid is sorted. The search
box is named by `quickSearchText` and sits in a `search` landmark named by `gridLabel`.

### Settings per grid

The dataset copies the provider's settings into `this.configs` when it is built. Change them in the
subclass constructor:

```ts
constructor() {
  super();
  this.configs = { ...this.configs, multiSelect: true, rowHeight: 56 };
}
```

| Setting             | What it does                                                                     |
| ------------------- | -------------------------------------------------------------------------------- |
| `rowHeight`         | Row height in pixels. Every row has the same height. Default 41.6.               |
| `density`           | `comfortable` or `compact`. See [Density](#density). Default `comfortable`.      |
| `pinFirstColumn`    | Keeps the first column in place sideways. See [Small screens](#small-screens).   |
| `copiedText`        | What screen readers hear after a copy. See [Copying](#copying).                  |
| `copiedRowText`     | The same text when one row was copied.                                           |
| `rowsToDisplay`     | How many rows the grid is at least tall, while it has that many.                 |
| `multiSelect`       | Adds a checkbox column for selecting several rows.                               |
| `selectOnClick`     | In a multi-select grid, whether clicking a row ticks it. Default `true`.         |
| `selectAllText`     | Accessible name of the select-all checkbox. See [Selection](#selection).         |
| `selectRowText`     | Accessible name of each row's checkbox. See [Selection](#selection).             |
| `openOnDoubleClick` | Whether a double click or Enter opens the record in a list view. Default `true`. |
| `hideColumnHeaders` | Hides the header row.                                                            |
| `hideBorders`       | Drops the outline and rounded corner, for a grid inside its own card.            |
| `gridLabel`         | The grid's name for screen readers. See [Accessibility](#accessibility).         |
| `showTotalRows`     | Shows the total number of records under the rows. Default `false`.               |
| `totalRowsText`     | The total's text, with a `{{ count }}` placeholder. See below.                   |
| `totalRowText`      | The same text for a total of exactly 1.                                          |
| `booleanTrueText`   | Screen-reader text of a true boolean cell. Default "Yes".                        |
| `booleanFalseText`  | Screen-reader text of a false boolean cell. Default "No".                        |
| `columnChooser`     | Adds the column chooser. See [Column settings](#column-settings).                |
| `columnChooserText` | Name and tooltip of the chooser button. Default "Choose columns".                |
| `resetColumnsText`  | Text of the chooser's reset button. Default "Reset columns".                     |
| `resizableColumns`  | Adds a resize handle to each header cell. Default `false`.                       |
| `resizeColumnText`  | Name of a resize handle, with a `{{ column }}` placeholder.                      |
| `columnsStateKey`   | Saves hidden columns and widths in `localStorage` under this key.                |
| `sortable`          | Makes the headings sort buttons. See [Sorting](#sorting-and-quick-search).       |
| `quickSearch`       | Adds the quick search box. See [Sorting](#sorting-and-quick-search).             |
| `quickSearchText`   | Name and placeholder of the search box. Default "Search".                        |

The total shows only when `getData` returns `{ items, totalRows }`. A plain array has no total, so
nothing shows. The count is formatted in the application's language. `totalRowsText` and
`totalRowText` are translation keys or plain text. The library defaults are `{{ count }} records`
and `{{ count }} record`; the framework's provider uses the `Grid-TotalRows` and `Grid-TotalRow`
keys.

For your own line under the rows, such as a sum, mark an element with the `footer` attribute. The grid
adds no style to it:

```html
<lib-data-grid>
  <p footer>Total: {{ sum() }}</p>
</lib-data-grid>
```

The status texts are `messageOnEmpty`, `messageOnFailed`, `messageOnLazyLoad` and
`loadingDisplayText`. They go through the translation pipe, so they may be keys or plain text. The
library defaults are plain English; the framework's provider uses the `Grid-Message-*` keys.
Set `showMessageOnEmpty` to `false` to leave an empty grid blank instead of showing `messageOnEmpty`.

<!-- example: data-grid-loading-and-empty -->

A failed load shows `messageOnFailed`, the first load included. Call `refresh()` to try again.

<!-- example: data-grid-load-failure -->

`recordBlockSize`, the block size, is read from the provider, not from the dataset. To change it,
subclass the provider.

<!-- example: data-grid-multi-select -->

### Toolbar

The actions of a list page go in the [ribbon](./ribbon.md). The grid's own toolbar is for a grid that
is only a part of a page, such as a child list in a form, whose actions would be ambiguous in the
page's ribbon.

Set `showButtons` and project the [action buttons](./action-buttons.md) with the `buttons` attribute
and `iconSize="small"`. They show in a bar above the header, and the grid drops its own border.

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

## Changing rows

After a save succeeds, change the loaded rows instead of reloading the grid. The grid keeps its
scroll position, and the next blocks still load as the user scrolls.

| Method                   | What it does                                                                                    |
| ------------------------ | ----------------------------------------------------------------------------------------------- |
| `addNewRow(row)`         | Adds a row after the loaded ones, which the API now holds. The next block starts one row later. |
| `addNewRow(row, false)`  | The same, for a row only the grid holds, such as one still to be saved.                         |
| `updateRow(key, row)`    | Replaces the data of the row with that key. The row keeps its key and its selection.            |
| `removeKeys(keys)`       | Removes the rows and their selection, only from the grid.                                       |
| `removeKeys(keys, true)` | The same, after the API deleted them. The next block starts that many rows earlier.             |

The keys are the grid's own row keys, as in `selectedRowKeys` or `getRowInternalKey(row)`, not the
rows' `id`. `selectedRowKeys` gives a copy, so the keys you read stay as they were after the rows
go. The total under the rows does not change by itself: set `totalRows` on the dataset.

The flags tell the grid whether the API's own list changed, so the next block starts at the right
row. A saved row moves the API's later rows down by one; a row not saved yet does not, and the
multi-editor adds its new rows with `false`. A delete on the API moves its later rows up, so pass
`true` to `removeKeys`; a removal still to be saved, as in the multi-editor, leaves it out. A wrong
flag skips a row, or loads one twice.

<!-- example: data-grid-editing-rows -->

## Copying

The text of a cell can be selected with the pointer and copied as usual. A drag that selects text
does not select or open the row. A double click still opens the record, and does not select a word.

Ctrl+C, or Cmd+C on a Mac, on a focused row copies whole rows as tab-separated text, one line per
row. It pastes into a spreadsheet as cells. A multi-select grid with ticked rows copies those, in
the grid's order; otherwise the focused row is copied. Only **loaded** rows are copied.

<!-- example: data-grid-density-and-copy -->

Each cell is copied as it shows: typed columns formatted in the application's language, `enum` and
`badge` values translated, and booleans as their screen-reader text, such as "Yes". Hidden columns
and `actions` columns are left out. A column with a `template` is copied as its value formatted by
its `type`, not as the template renders it. Tabs and line breaks inside a value become spaces.

The grid writes through `navigator.clipboard.writeText`. Where the Clipboard API is missing, such
as on a page not served over HTTPS, the keys do nothing. When the user has selected text, Ctrl+C is
left to the browser, which copies that text.

After a copy, screen readers hear "Copied 3 rows" from the grid's polite status region. The text is
`copiedText`, with a `{{ count }}` placeholder, and `copiedRowText` for a single row. They are
translation keys or plain text. The library defaults are `Copied {{ count }} rows` and
`Copied 1 row`; the framework's provider uses the `Grid-Copied` and `Grid-CopiedRow` keys.

## Density

Set `density: 'compact'` for tighter rows on dense screens. A compact grid has 32px rows, a slimmer
header and less padding in each cell. The default, `comfortable`, is the grid as it always was.

```ts
constructor() {
  super();
  this.configs = { ...this.configs, density: 'compact' };
}
```

A `rowHeight` of your own wins in either density. The rule is: a compact grid uses 32px while
`rowHeight` is the default 41.6px, and any other value is kept. That holds whether the dataset or
your configs provider sets it. Setting `rowHeight: 41.6` yourself is the same as not setting it.
`DataGridDataset.effectiveRowHeight` gives the height the grid uses.

## Stripes

Every other row is shaded, so the eye can follow a row across a wide grid. Set `striped` to
`false` for plain rows:

```html
<lib-data-grid [striped]="false"></lib-data-grid>
```

Plain rows suit a theme where the stripe lowers the contrast of the text on it, as in some dark
themes, or a grid where the selected row must stand out. Hover and selection look the same either
way.

## Small screens

When the columns are wider than the grid, the rows scroll sideways and the header follows them.
The grid makes room for the horizontal scrollbar, so it never covers the last row.

Set `pinFirstColumn: true` to keep the first column in place while the rest scrolls under it. In a
multi-select grid the selection column stays with it. A thin line marks where the pinned part ends.
The pinned column is the first one the user sees: when the user hides the first column, the next
one is pinned. Pinned columns can be resized as usual.

```ts
constructor() {
  super();
  this.configs = { ...this.configs, pinFirstColumn: true };
}
```

Keep the pinned column narrow, such as a name or a code, so the other columns keep room to scroll.

## Column settings

Users can hide, show and resize columns, and the grid can remember what they chose.

<!-- example: data-grid-column-settings -->

```ts
constructor() {
  super();
  this.configs = {
    ...this.configs,
    columnChooser: true,
    resizableColumns: true,
    columnsStateKey: 'customers',
  };
}
```

### Hiding columns

`columnChooser: true` adds a small button at the end of the header. It opens a list of the
columns, each with a checkbox, and a Reset columns button. The list shows each column's translated
`headerName`. A hidden column leaves the header, the rows and the grid template.

- `hidden: true` on a column starts it hidden. The user can show it from the chooser.
- `hideable: false` keeps a column always visible and out of the chooser. Use it for the column
  that names the record. An `actions` column is not hideable unless it sets `hideable: true`. The
  selection column is never in the chooser.
- The last visible data column cannot be hidden: its checkbox is disabled.
- Reset columns shows the columns as declared, drops every width and clears the saved state.

The button does not show with `hideColumnHeaders`. The header and the rows keep room at their end
for it, so the columns stay in line.

### Resizing columns

`resizableColumns: true` adds a handle at the end edge of each header cell. The selection and
`actions` columns have none.

- Drag the handle to change the width. A resized column becomes a fixed track of that many pixels
  instead of its `size`.
- Double-click the handle to give the column its `size` back.
- A column is at least 48px wide (`MIN_GRID_COLUMN_WIDTH`, 3rem at the default font size).

The width is the column's track in the rows' grid template. The header copies the width of the
cells as they render, as it does for every column, so the heading stays over its cells.

### Saving the columns

With `columnsStateKey`, the grid saves the hidden columns and the widths in `localStorage` under
`zambon-dev.grid.{columnsStateKey}`, and restores them when it starts. Use a key unique to the
grid. The value is JSON, keyed by column `field`:

```json
{ "hidden": ["city", "phone"], "widths": { "email": 280 } }
```

- A field no column has any more is ignored, and so is a value that does not parse.
- A saved state that would hide every data column is ignored.
- Nothing is read or saved where there is no `localStorage`, such as a prerender.

Give each column a unique `field`: two columns with the same field hide and resize together.

### From code

The dataset holds the state. `visibleColumns` lists the columns that show.
`setColumnHidden(field, hidden)` and `setColumnWidth(field, width)` change them as the user does;
a `null` width gives the column its size back. `resetColumns()` does what the reset button does.

### Texts

The button is named by `columnChooserText` and the reset by `resetColumnsText`. Each handle is
named by `resizeColumnText`, where `{{ column }}` is the column's header. They are translation keys
or plain text. The library defaults are "Choose columns", "Reset columns" and
"Resize {{ column }}"; the framework's provider uses the `Grid-Columns`, `Grid-ResetColumns` and
`Grid-ResizeColumn` keys.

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

With an empty `headerName`, the header cell holds hidden text that names the column for screen
readers. It is `actionsColumnText`, a translation key or plain text. The library default is
`Actions`; the framework's provider uses the `Grid-Actions` key.

## Opening a record

A double click on a row, or Enter on the focused row, emits `rowActivated` on the dataset, with
the row's data. A disabled grid emits nothing.

In the framework's list views, the Open button (`framework-button-open-record`) listens to it. A
double click or Enter opens the record the way the button does, with the same `rootPath` and
`elementPath`, so a screen with an Open button gets it with no change. Nothing opens when the
button is disabled, hidden or not allowed for the user. A screen without an Open button opens
nothing; subscribe to `rowActivated` yourself to act on it.

A button or link in a column `template` of your own gets the double click too, unless it stops
it: add `(dblclick)="$event.stopPropagation()"` to it. The row checkbox and the actions column
already do.

Set `openOnDoubleClick: false` in the grid's configs to turn it off. It turns off Enter as well,
since both go through `rowActivated`:

```ts
constructor() {
  super();
  this.configs = { ...this.configs, openOnDoubleClick: false };
}
```

## Accessibility

The grid follows the WAI-ARIA grid pattern at **row level**. The focus moves from row to row, not
from cell to cell. A row is the thing users open and select, and one focusable element per row
keeps the pattern simple while virtual scrolling adds and removes rows.

<!-- example: data-grid-keyboard -->

### Roles

- The header and the rows sit in an element with `role="grid"`. The toolbar above and the total
  below are outside it.
- The header is a `row` of `columnheader` cells, with `aria-rowindex="1"`.
- Each data row is a `row` of `gridcell` cells. `aria-rowindex` is its position, counting the
  header as 1, so the first data row is 2. With `hideColumnHeaders` the first data row is 1.
- Each row has `aria-selected`, `true` or `false`.
- `aria-rowcount` counts every row, the header included. It is the `totalRows` of the last load
  plus the header. Without a total it is the loaded rows once the last block is in, and `-1`
  ("unknown") while more rows may come.
- A multi-select grid has `aria-multiselectable="true"`. A disabled grid has `aria-disabled="true"`.
- The `gridLabel` setting names the grid, such as "Orders". It is a translation key or plain text.
  It has no default; set it whenever the page does not make the grid's purpose clear.
- The loading, lazy-load, empty and failure messages are not rows. Screen readers hear them from a
  polite `role="status"` region after the grid. The copies shown inside the body are hidden from
  them.

### Focus

The grid is one Tab stop. Only one row has `tabindex="0"`: the focused row, or the first row when
no row is focused. Every other row has `tabindex="-1"`. Tab moves into the grid on that row, then
to that row's action buttons, if it has any, and the next Tab leaves the grid.

The column chooser button is a Tab stop of its own, before the header. It sits outside the grid
element, because a row holds only cells. It has `aria-haspopup="dialog"` and `aria-expanded`. The
chooser opens as a `dialog` named like the button. The focus moves to its first checkbox and stays
inside. Escape, or a click outside, closes it and puts the focus back on the button.

Each resize handle is a Tab stop with `role="separator"`, `aria-orientation="vertical"`, the width
in `aria-valuenow` and the minimum in `aria-valuemin`. Arrow Right widens the column by 16px and
Arrow Left narrows it.

When the focused row scrolls out of the rendered rows, the first rendered row takes the Tab stop,
so the grid stays reachable. After `refresh()`, or when the focused row is removed, the Tab stop
goes back to the first row. The focus itself does not move.

The focused row shows a ring in `--color-focus-ring` when it was reached with the keyboard.

A disabled grid has no row in the Tab order. While it has rows, its scroll area takes the Tab stop
instead, named by `gridLabel`, so a keyboard user can still scroll the rows with the arrow keys and
the page keys.

The row checkbox has `tabindex="-1"`: keyboard users select with Space on the row and open with
Enter. The action buttons are Tab stops in the tabbable row only, so a keyboard user moves to a row
with the arrow keys, then presses Tab to reach its actions. In the other rows they have
`tabindex="-1"`. A control a cell template adds keeps its own Tab stop unless you give it
`tabindex="-1"`. The select-all checkbox in the header stays in the Tab order.

### Keys

| Key                  | On a focused row                                     |
| -------------------- | ---------------------------------------------------- |
| Arrow Down, Arrow Up | Focus the next or previous row.                      |
| Home, End            | Focus the first or last **loaded** row.              |
| Page Down, Page Up   | Move by as many rows as the grid shows.              |
| Space                | In a multi-select grid, select the row, or clear it. |
| Enter                | Activate the row: `rowActivated`, as a double click. |
| Ctrl+C, Cmd+C        | Copy the selected rows, or the focused row.          |

Moving the focus makes the row the dataset's focused row. A single-select grid also selects it, as
a click does. A multi-select grid leaves the selection alone; Space changes it.

A row outside the rendered rows is not in the page yet. The grid scrolls it into view and focuses
it once it renders. Moving to within a page of the last loaded row loads the next block, as
scrolling there does.

The grid ignores the keys while it is `disabled`, and when the key comes from a control inside a
cell, such as a button or an input. Escape is left to the page, for example to close a dialog.

## Theming

The grid has no component tokens. It reads `--color-surface-solid`, `--color-line` and
`--color-line-strong` for its frame and header, `--state-hover` for the striped rows, `--state-selected`
for the row under the pointer, and `--state-selected` with `--color-line-selected` for selected rows. Row action buttons use
`--color-content-secondary`, `--state-hover` on hover, `--color-danger` for `danger`, and
`--color-focus-ring` for the keyboard focus ring. Pinned cells use `--color-surface-solid` under
the row's tint, and `--color-line-strong` for the line at their end. Its corner radius is
`--surface-radius`, which falls back to `0.5rem`. The column chooser takes its frame and gap from the
shared floating-surface tokens; see [Floating surfaces](../guides/design-tokens.md#floating-surfaces). See [Theming](../guides/design-tokens.md).
