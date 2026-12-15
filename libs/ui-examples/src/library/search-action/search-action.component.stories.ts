import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { SearchActionComponent } from '@zambon-dev/ui/library';
import { expect, userEvent } from 'storybook/test';
import { SearchActionAsyncExample } from '../../examples/search-action/search-action-async.example';
import { SearchActionCustomExample } from '../../examples/search-action/search-action-custom.example';
import { SearchActionOverviewExample } from '../../examples/search-action/search-action-overview.example';
import { setRootTokens, TOUCH_FLOATING_SURFACE } from '../floating-surface-tokens';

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

/** The ring the focus tokens resolve to in the current theme, with the 2px gap the field and buttons add. */
interface TokenRing {
  outlineWidth: string;
  outlineColor: string;
  outlineOffset: string;
}

/** Reads the tokens through a probe element, then removes it so it does not show in the story. */
const tokenRing = (canvasElement: HTMLElement): TokenRing => {
  const probe = document.createElement('div');
  probe.style.outline = 'var(--focus-ring-width) solid var(--color-focus-ring)';
  probe.style.outlineOffset = 'calc(var(--focus-ring-offset) + 2px)';
  canvasElement.appendChild(probe);
  const { outlineWidth, outlineColor, outlineOffset } = getComputedStyle(probe);
  probe.remove();
  return { outlineWidth, outlineColor, outlineOffset };
};

const expectTokenRing = async (element: Element, tokens: TokenRing): Promise<void> => {
  const ring = getComputedStyle(element);
  await expect(ring.outlineStyle).toBe('solid');
  await expect(ring.outlineWidth).toBe(tokens.outlineWidth);
  await expect(ring.outlineColor).toBe(tokens.outlineColor);
  await expect(ring.outlineOffset).toBe(tokens.outlineOffset);
};

/** Tabs until the element has focus, as a keyboard user would reach it. */
const tabTo = async (target: () => Element | null): Promise<Element> => {
  for (let step = 0; step < 30 && document.activeElement !== target(); step++) {
    await userEvent.tab();
  }
  const element = target();
  await expect(element).toHaveFocus();
  return element as Element;
};

/**
 * The field reached with Tab shows the library's focus ring, drawn from the focus tokens: an outline
 * with a 2px gap, as on the other fields and buttons. The play function checks it.
 */
export const KeyboardFocus: Story = {
  render: Primary.render,
  play: async ({ canvasElement }) => {
    const tokens = tokenRing(canvasElement);
    await tabTo(() => document.querySelector('input[role="combobox"]'));
    await expectTokenRing(canvasElement.querySelector('.lib-search-action-field')!, tokens);
  },
};

/** The same ring in the dark theme. */
export const KeyboardFocusDark: Story = {
  ...KeyboardFocus,
  name: 'Keyboard focus (dark)',
  globals: { theme: 'dark' },
};

/** The icon button below `compactBelow`, reached with Tab, shows the same ring. */
export const KeyboardFocusCompact: Story = {
  render: Compact.render,
  name: 'Keyboard focus (compact)',
  play: async ({ canvasElement }) => {
    const tokens = tokenRing(canvasElement);
    const trigger = await tabTo(() => canvasElement.querySelector('.lib-search-action-trigger'));
    await expectTokenRing(trigger, tokens);
  },
};

/** In the full-screen sheet, the field shows the same ring. Dark theme. */
export const KeyboardFocusSheetDark: Story = {
  render: Sheet.render,
  name: 'Keyboard focus (sheet, dark)',
  globals: { theme: 'dark' },
  play: async ({ canvasElement }) => {
    const tokens = tokenRing(canvasElement);
    const trigger = await tabTo(() => canvasElement.querySelector('.lib-search-action-trigger'));
    await userEvent.keyboard('{Enter}');
    await settle();
    await expect(field()).toHaveFocus();
    await expectTokenRing(document.querySelector('[role="dialog"] .lib-search-action-field')!, tokens);
    await expect(trigger).not.toHaveFocus();
  },
};

/**
 * A button in the no-results slot joins the field's Tab order: Tab from the field reaches it, and Esc
 * returns to the field with the text kept. Pressing it calls `setQuery('', 'actions')`: the text clears,
 * the Actions scope turns on, and focus is back in the field with the results open. The play function
 * walks it.
 */
export const SlotKeyboard: Story = {
  render: CustomTemplates.render,
  name: 'Keyboard in the slots',
  play: async () => {
    await typeQuery('xqzt');
    await userEvent.tab();
    const button = document.querySelector('.lib-search-action-empty button');
    await expect(button).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect(field()).toHaveFocus();
    await expect(field().value).toBe('xqzt');

    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await settle();
    await expect(field()).toHaveFocus();
    await expect(field().value).toBe('');
    await expect(field()).toHaveAttribute('aria-expanded', 'true');
    await expect(document.querySelector('.lib-search-action-scope-pill')).toHaveTextContent('Actions');
  },
};

/** Opened again, the sheet selects the earlier text, so typing replaces it. */
export const SheetReopen: Story = {
  render: Sheet.render,
  name: 'Sheet reopened',
  play: async ({ canvasElement }) => {
    await openFromButton(canvasElement);
    await typeQuery('harb');
    document.querySelector<HTMLButtonElement>('.lib-search-action-back')?.click();
    await settle();
    await openFromButton(canvasElement);
    const input = field();
    await expect(input).toHaveFocus();
    await expect([input.selectionStart, input.selectionEnd]).toEqual([0, 4]);
  },
};

/** The results with the floating-surface tokens overridden on the document root. */
export const ResultsWithTokensOverridden: Story = {
  ...Results,
  beforeEach: () => setRootTokens(TOUCH_FLOATING_SURFACE),
};
