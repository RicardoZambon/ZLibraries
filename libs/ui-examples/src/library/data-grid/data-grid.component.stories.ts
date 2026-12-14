import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { DataGridComponent } from '@zambon-dev/ui/library';
import { DataGridBasicExample } from '../../examples/data-grid/data-grid-basic.example';
import { DataGridCustomCellsExample } from '../../examples/data-grid/data-grid-custom-cells.example';
import { DataGridEditingRowsExample } from '../../examples/data-grid/data-grid-editing-rows.example';
import { DataGridFilteringExample } from '../../examples/data-grid/data-grid-filtering.example';
import { DataGridLargeDataExample } from '../../examples/data-grid/data-grid-large-data.example';
import { DataGridLoadingAndEmptyExample } from '../../examples/data-grid/data-grid-loading-and-empty.example';
import { DataGridOverviewExample } from '../../examples/data-grid/data-grid-overview.example';
import { DataGridSortingAndSearchExample } from '../../examples/data-grid/data-grid-sorting-and-search.example';
import { DataGridColumnSettingsExample } from '../../examples/data-grid/data-grid-column-settings.example';
import { DataGridChildListExample } from '../../examples/data-grid/data-grid-child-list.example';
import { DataGridDensityAndCopyExample } from '../../examples/data-grid/data-grid-density-and-copy.example';
import { DataGridKeyboardExample } from '../../examples/data-grid/data-grid-keyboard.example';
import { DataGridLoadFailureExample } from '../../examples/data-grid/data-grid-load-failure.example';
import { DataGridMultiSelectExample } from '../../examples/data-grid/data-grid-multi-select.example';
import { DataGridRowActionsExample } from '../../examples/data-grid/data-grid-row-actions.example';
import { DataGridToolbarExample } from '../../examples/data-grid/data-grid-toolbar.example';
import { DataGridTypedColumnsExample } from '../../examples/data-grid/data-grid-typed-columns.example';

const meta: Meta<DataGridComponent> = {
  component: DataGridComponent,
  decorators: [
    moduleMetadata({
      imports: [
        DataGridBasicExample,
        DataGridCustomCellsExample,
        DataGridEditingRowsExample,
        DataGridFilteringExample,
        DataGridLargeDataExample,
        DataGridLoadingAndEmptyExample,
        DataGridOverviewExample,
        DataGridSortingAndSearchExample,
        DataGridChildListExample,
        DataGridColumnSettingsExample,
        DataGridDensityAndCopyExample,
        DataGridKeyboardExample,
        DataGridLoadFailureExample,
        DataGridMultiSelectExample,
        DataGridRowActionsExample,
        DataGridToolbarExample,
        DataGridTypedColumnsExample,
      ],
    }),
  ],
  title: 'Library/Data Grid/Data Grid',
};
export default meta;
type Story = StoryObj<DataGridComponent>;

export const Primary: Story = {
  render: () => ({ template: `<example-data-grid-basic></example-data-grid-basic>` }),
};

export const WithButtons: Story = {
  render: () => ({ template: `<example-data-grid-toolbar></example-data-grid-toolbar>` }),
};

export const ChildListWithButtons: Story = {
  render: () => ({ template: `<example-data-grid-child-list></example-data-grid-child-list>` }),
};

/**
 * Multi-select over rows taller than the 41.6px default. Anything misaligned in the selection
 * column stands out at this height, so this is the story to check the checkbox centring.
 */
export const MultiSelectTallRows: Story = {
  render: () => ({ template: `<example-data-grid-multi-select></example-data-grid-multi-select>` }),
};

/** The first load fails and the grid says so. Try again loads the rows; one has no customer. */
export const LoadFailure: Story = {
  render: () => ({ template: `<example-data-grid-load-failure></example-data-grid-load-failure>` }),
};

/**
 * Typed columns: currency, percent, a UTC date and time, a paid check and a status badge, each
 * formatted in the application language, with the total number of records under the rows.
 */
export const TypedColumns: Story = {
  render: () => ({ template: `<example-data-grid-typed-columns></example-data-grid-typed-columns>` }),
};

/**
 * Edit and Delete buttons in each row, select all in the header of a multi-select grid, and a
 * double click on a row. The line under the grid shows what happened.
 */
export const RowActions: Story = {
  render: () => ({ template: `<example-data-grid-row-actions></example-data-grid-row-actions>` }),
};

/**
 * The grid from the keyboard: one Tab stop, the arrows, Home, End and the page keys between rows,
 * Enter to open one. 250 rows arrive a block at a time as the focus moves down.
 */
export const Keyboard: Story = {
  render: () => ({ template: `<example-data-grid-keyboard></example-data-grid-keyboard>` }),
};

/**
 * The column chooser, resize handles between headings and the state kept in `localStorage`. Reload
 * the story: the columns stay as you left them until Reset columns.
 */
export const ColumnSettings: Story = {
  render: () => ({ template: `<example-data-grid-column-settings></example-data-grid-column-settings>` }),
};

/**
 * A compact grid wider than its frame, with the first column pinned while the rest scrolls sideways.
 * Tick rows and press Ctrl+C or Cmd+C to copy them as tab-separated text.
 */
export const DensityAndCopy: Story = {
  render: () => ({ template: `<example-data-grid-density-and-copy></example-data-grid-density-and-copy>` }),
};

/** `striped` off: plain rows. Hover and selection look as they do with stripes. */
export const Unstriped: Story = {
  render: () => ({ template: `<example-data-grid-basic [striped]="false"></example-data-grid-basic>` }),
};

/** Plain rows in the dark theme, where the stripes cost the most contrast. */
export const UnstripedDark: Story = {
  ...Unstriped,
  name: 'Unstriped (dark)',
  globals: { theme: 'dark' },
};

export const Disabled: Story = {
  render: () => ({ template: `<example-data-grid-basic [disabled]="true"></example-data-grid-basic>` }),
};

/**
 * Every feature at once: 500 orders a block at a time, search and a status filter in the
 * toolbar, typed columns, row actions, multi-select, the column chooser and resizable columns.
 */
export const OrdersScreen: Story = {
  render: () => ({ template: `<example-data-grid-overview></example-data-grid-overview>` }),
};

/**
 * Search and a status filter call `setFilters`, which reloads from the first block. The total
 * follows the filters, and a search with no match shows the empty message.
 */
export const Filtering: Story = {
  render: () => ({ template: `<example-data-grid-filtering></example-data-grid-filtering>` }),
};

/**
 * 10,000 orders behind an API that takes 400ms per block. The grid draws only the rows in view
 * and loads the next block as the user scrolls.
 */
export const LargeData: Story = {
  render: () => ({ template: `<example-data-grid-large-data></example-data-grid-large-data>` }),
};

/**
 * Add, ship and remove orders in place with `addNewRow`, `updateRow` and `removeKeys`. Scroll
 * afterwards: the next blocks still load.
 */
export const EditingRows: Story = {
  render: () => ({ template: `<example-data-grid-editing-rows></example-data-grid-editing-rows>` }),
};

/**
 * The loading text during a slow load, and the empty message when a load returns nothing.
 */
export const LoadingAndEmpty: Story = {
  render: () => ({ template: `<example-data-grid-loading-and-empty></example-data-grid-loading-and-empty>` }),
};

/**
 * Column templates: initials and a city for the customer, a bar for the quantity and a badge for
 * the payment. `customClass` makes the total bold.
 */
export const CustomCells: Story = {
  render: () => ({ template: `<example-data-grid-custom-cells></example-data-grid-custom-cells>` }),
};

/**
 * Sortable headings and the quick search box. Both reach `getData`: `sort` as `{ [field]: direction }`
 * and `search` as the trimmed text. The line under the grid shows the last request.
 */
export const SortingAndSearch: Story = {
  render: () => ({ template: `<example-data-grid-sorting-and-search></example-data-grid-sorting-and-search>` }),
};
