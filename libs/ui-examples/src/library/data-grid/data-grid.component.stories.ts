import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { DataGridComponent } from '@zambon-dev/ui/library';
import { DataGridBasicExample } from '../../examples/data-grid/data-grid-basic.example';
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

export const Disabled: Story = {
  render: () => ({ template: `<example-data-grid-basic [disabled]="true"></example-data-grid-basic>` }),
};
