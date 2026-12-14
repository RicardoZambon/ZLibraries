import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { SearchActionComponent } from '@zambon-dev/ui/library';
import { SearchActionAsyncExample } from '../../examples/search-action/search-action-async.example';
import { SearchActionCustomExample } from '../../examples/search-action/search-action-custom.example';
import { SearchActionOverviewExample } from '../../examples/search-action/search-action-overview.example';

const meta: Meta<SearchActionComponent> = {
  component: SearchActionComponent,
  decorators: [
    moduleMetadata({ imports: [SearchActionAsyncExample, SearchActionCustomExample, SearchActionOverviewExample] }),
  ],
  title: 'Library/Search action/Search action',
};
export default meta;
type Story = StoryObj<SearchActionComponent>;

/** Longer than the 200 ms debounce, so the results have been refilled. */
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 400));

const field = (): HTMLInputElement => {
  const input = document.querySelector<HTMLInputElement>('input[role="combobox"]');
  if (!input) throw new Error('The search field is not on the page');
  return input;
};

/** Focuses the field and types, as a user would, then waits for the results. */
const typeQuery = async (text: string): Promise<void> => {
  const input = field();
  input.focus();
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await settle();
};

const openFromButton = async (canvasElement: HTMLElement): Promise<void> => {
  const trigger = canvasElement.querySelector<HTMLButtonElement>('.lib-search-action-trigger');
  if (!trigger) throw new Error('The search icon button is not on the page');
  trigger.click();
  await settle();
};

/** The idle field in a toolbar, with its shortcut hint. Wide-screen layout at any viewport width. */
export const Primary: Story = {
  render: () => ({
    template: `<example-search-action-overview [compactBelow]="0" [sheetBelow]="0"></example-search-action-overview>`,
  }),
};

/** Focused with an empty query: recent items and suggested actions. */
export const Focused: Story = {
  render: Primary.render,
  play: async () => {
    field().focus();
    await settle();
  },
};

/** Typing: matches grouped into records, actions and recent, in bold and underlined. */
export const Results: Story = {
  render: Primary.render,
  play: () => typeQuery('harb'),
};

/** The same results in the dark theme. */
export const ResultsDark: Story = {
  ...Results,
  name: 'Results (dark)',
  globals: { theme: 'dark' },
};

/** `>` typed first limits the search to actions. A disabled action says why it cannot run. Dark theme. */
export const ActionsOnlyDark: Story = {
  render: Primary.render,
  name: 'Actions only (dark)',
  globals: { theme: 'dark' },
  play: () => typeQuery('>exp'),
};

/** Nothing matches: the no-results block, which is announced as well. */
export const NoResults: Story = {
  render: Primary.render,
  play: () => typeQuery('xqzt'),
};

/** Records still loading from the server, while the local actions already show. */
export const Loading: Story = {
  render: () => ({
    template: `<example-search-action-async [latency]="3600000" [compactBelow]="0" [sheetBelow]="0"></example-search-action-async>`,
  }),
  play: () => typeQuery('port'),
};

/** Disabled: dimmed, and the shortcut is off. */
export const Disabled: Story = {
  render: () => ({
    template: `<example-search-action-overview [disabled]="true" [compactBelow]="0" [sheetBelow]="0"></example-search-action-overview>`,
  }),
};

/** Below `compactBelow`: an icon button that opens the field and its results in a popover. */
export const Compact: Story = {
  render: () => ({
    template: `<example-search-action-overview [compactBelow]="100000" [sheetBelow]="0"></example-search-action-overview>`,
  }),
  play: async ({ canvasElement }) => {
    await openFromButton(canvasElement);
    await typeQuery('harb');
  },
};

/** Below `sheetBelow`: the icon button opens a full-screen sheet with 44 px rows. */
export const Sheet: Story = {
  render: () => ({
    template: `<example-search-action-overview [compactBelow]="100000" [sheetBelow]="100000"></example-search-action-overview>`,
  }),
  play: async ({ canvasElement }) => {
    await openFromButton(canvasElement);
    await typeQuery('harb');
  },
};

/** The sheet in the dark theme, with an empty query. */
export const SheetDark: Story = {
  render: Sheet.render,
  name: 'Sheet (dark)',
  globals: { theme: 'dark' },
  play: async ({ canvasElement }) => {
    await openFromButton(canvasElement);
  },
};

/** A custom row template, a custom no-results block and translated texts. */
export const CustomTemplates: Story = {
  render: () => ({
    template: `<example-search-action-custom [compactBelow]="0" [sheetBelow]="0"></example-search-action-custom>`,
  }),
  play: () => typeQuery('harb'),
};
