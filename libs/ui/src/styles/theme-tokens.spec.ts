import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/*
 * The Jest environment drops component styles, so no spec can read a computed style. These checks
 * read the stylesheets instead: each token must reach the declaration it is documented to drive,
 * and nothing else may set it there. Storybook and the style snapshot show the result.
 */

const SRC: string = join(__dirname, '..');

function read(path: string): string {
  return readFileSync(join(SRC, path), 'utf8').replace(/\r\n/g, '\n');
}

/** The body of the block opened by `selector {`, from the first match at or after `from`. */
function blockBody(source: string, selector: string, from = 0): string {
  const open: number = source.indexOf(`${selector} {`, from);
  if (open < 0) {
    throw new Error(`No block "${selector}"`);
  }
  const start: number = source.indexOf('{', open) + 1;
  let depth = 1;
  let index: number = start;
  while (depth > 0 && index < source.length) {
    const char: string = source[index];
    if (char === '{') depth++;
    if (char === '}') depth--;
    index++;
  }
  return source.slice(start, index - 1);
}

/** The block reached through the nested selectors, outermost first. */
function rule(source: string, ...selectors: string[]): string {
  return selectors.reduce((body: string, selector: string) => blockBody(body, selector), source);
}

/** Declarations written directly in a block, nested blocks left out, as `property: value`. */
function declarations(body: string): string[] {
  let flat = '';
  let depth = 0;
  for (const char of body) {
    if (char === '{') depth++;
    if (depth === 0) flat += char;
    if (char === '}') depth--;
  }
  return flat
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '$1')
    .split(';')
    .map((line: string) => line.replace(/\s+/g, ' ').trim())
    .filter((line: string) => line.includes(':') && !line.startsWith('@'));
}

function expectDeclarations(body: string, expected: string[]): void {
  expect(declarations(body)).toEqual(expect.arrayContaining(expected));
}

const FRAME: string[] = [
  'border: var(--popover-border)',
  'border-radius: var(--popover-radius)',
  'background-color: var(--popover-bg)',
  'box-shadow: var(--popover-shadow)',
];

describe('floating surface tokens reach their styles', () => {
  it('declares each token with the default the spec gives it', () => {
    expectDeclarations(rule(read('styles/variables.scss'), '@layer tokens', ':root'), [
      '--popover-bg: var(--color-surface-solid)',
      '--popover-border: 1px solid var(--color-line)',
      '--popover-radius: var(--radius-control)',
      '--popover-shadow: var(--shadow-overlay)',
      '--popover-offset: 0.25rem',
      '--popover-padding: 0.25rem',
      '--popover-item-min-height: 2.25rem',
      '--popover-item-padding: 0.5rem 0.625rem',
      '--popover-item-radius: var(--radius-field)',
      '--z-modal: 50',
      '--z-popover: 1000',
    ]);
  });

  it('ribbon button menu: frame, padding, rows and states from the set', () => {
    const list: string = rule(
      read('library/components/ribbon-button/ribbon-button.component.scss'),
      'ul.options-dropdown',
    );
    expectDeclarations(list, [...FRAME, 'padding: var(--popover-padding)']);
    const row: string = blockBody(list, 'li');
    expectDeclarations(row, [
      'min-height: var(--popover-item-min-height)',
      'padding: var(--popover-item-padding)',
      'border-radius: var(--popover-item-radius)',
      'font-size: var(--text-body)',
    ]);
    expectDeclarations(blockBody(row, '&:hover'), ['background-color: var(--state-hover)']);
    expectDeclarations(blockBody(row, '&.disabled'), ['opacity: var(--opacity-disabled)']);
  });

  it('catalog select list: frame and padding from the set, row radius, no stripes, a plain hover', () => {
    const list: string = rule(read('library/components/catalog-select/catalog-select.component.scss'), '\n.dropdown');
    expectDeclarations(list, [...FRAME, 'padding: var(--popover-padding)']);
    const item: string = rule(list, 'li', '&.dropdown-item');
    expectDeclarations(item, ['border-radius: var(--popover-item-radius)']);
    expectDeclarations(blockBody(item, '&:hover'), ['background-color: var(--state-hover)']);
    expectDeclarations(blockBody(item, '&.focused'), [
      'background-color: var(--state-selected)',
      'box-shadow: inset 0 0 0 1px var(--color-focus-ring)',
    ]);
    expect(list).not.toContain('nth-child');
    expect(list).not.toContain('color-mix');
  });

  it('static dropdown: frame from the set', () => {
    expectDeclarations(rule(read('styles/components/dropdown-static.scss'), '.dropdown', '\n  ul'), FRAME);
  });

  it('language menu: frame, gap, layer, padding and row radius from the set', () => {
    const scss: string = read('shared/auth/components/language-selector/language-selector.component.scss');
    const list: string = rule(scss, '.dropdown', '\n  ul');
    expectDeclarations(list, [
      ...FRAME,
      'padding: var(--popover-padding)',
      'margin-top: var(--popover-offset)',
      'z-index: var(--z-popover)',
    ]);
    const item: string = blockBody(list, '.dropdown-item');
    expectDeclarations(item, [
      'min-height: var(--popover-item-min-height)',
      'border-radius: var(--popover-item-radius)',
    ]);
    expectDeclarations(blockBody(item, '&:focus-visible'), [
      'background-color: var(--state-selected)',
      'box-shadow: inset 0 0 0 1px var(--color-focus-ring)',
    ]);
  });

  it('notifications panel: frame, gap and layer from the set', () => {
    const scss: string = read('shared/layouts/top-bar/notifications/notifications.component.scss');
    expectDeclarations(rule(scss, '.notifications', '.notifications-panel'), [
      ...FRAME,
      'margin-top: var(--popover-offset)',
      'z-index: var(--z-popover)',
    ]);
  });

  it('search action results: frame, list padding and row height from the set', () => {
    const scss: string = read('library/components/search-action/search-action.component.scss');
    expectDeclarations(rule(scss, '\n.lib-search-action-popover'), FRAME);
    expectDeclarations(rule(scss, '\n.lib-search-action-listbox'), ['padding: var(--popover-padding)']);
    expectDeclarations(rule(scss, '\n.lib-search-action-option'), [
      'min-height: var(--popover-item-min-height)',
      'border-radius: var(--popover-item-radius)',
    ]);
  });

  it('grid column chooser: frame from the set', () => {
    expectDeclarations(rule(read('library/components/data-grid/data-grid.component.scss'), '\n.column-chooser'), FRAME);
  });

  it('date input calendar: frame from the set, shadow included, only where it floats', () => {
    const scss: string = read('library/components/calendar/calendar.component.scss');
    expectDeclarations(rule(scss, ':host(.date-input-calendar)'), FRAME);
  });

  it('toast: the floating-surface background', () => {
    expectDeclarations(rule(read('framework/components/toast/toast.component.scss'), '\n:host'), [
      'background-color: var(--popover-bg)',
    ]);
  });

  it('modal: its layer from the set', () => {
    expectDeclarations(rule(read('library/components/modal/modal.component.scss'), '\n:host'), [
      'z-index: var(--z-modal)',
    ]);
  });

  it('declares no layer token for the CDK overlays, which open in the top layer where z-index does nothing', () => {
    const tokens: string[] = declarations(rule(read('styles/variables.scss'), '@layer tokens', ':root'));
    expect(tokens.filter((line: string) => line.startsWith('--z-'))).toEqual(['--z-modal: 50', '--z-popover: 1000']);
    expect(read('styles/common.scss')).not.toContain('overlay');
  });
});
