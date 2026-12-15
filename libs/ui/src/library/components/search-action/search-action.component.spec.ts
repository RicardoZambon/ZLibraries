import { InteractivityChecker } from '@angular/cdk/a11y';
import { Component, Signal, signal, viewChild, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { highlightSegments, SearchActionComponent } from './search-action.component';
import {
  SearchActionGroup,
  SearchActionLabels,
  SearchActionQuery,
  SearchActionScope,
  SearchActionSelection,
} from './search-action.models';

const GROUPS: SearchActionGroup[] = [
  {
    id: 'records',
    label: 'Records',
    items: [
      { id: 'r1', label: 'Harbor Expansion', description: 'Project · PRJ-1043', icon: 'fa-solid fa-folder-open' },
      { id: 'r2', label: 'Harbor dredging', description: 'Contract' },
    ],
  },
  {
    id: 'actions',
    label: 'Actions',
    items: [
      { id: 'a1', label: 'Export Harbor to Excel', shortcut: 'Ctrl E' },
      { id: 'a2', label: 'Send Harbor for review', disabled: true },
    ],
  },
  { id: 'recent', label: 'Recent', items: [{ id: 'h1', label: 'Harbor schedule', meta: '2 h ago' }] },
];

const SCOPES: SearchActionScope[] = [
  { id: 'records', label: 'Records', count: 2 },
  { id: 'actions', label: 'Actions', prefix: '>', icon: 'fa-solid fa-bolt' },
];

@Component({
  imports: [SearchActionComponent],
  template: `
    <button type="button" id="outside">Outside</button>
    <input id="other-field" />
    <lib-search-action
      [groups]="groups()"
      [scopes]="scopes()"
      [debounce]="debounce()"
      [minChars]="minChars()"
      [maxPerGroup]="maxPerGroup()"
      [labels]="labels()"
      [disabled]="disabled()"
      [shortcut]="shortcut()"
      (queryChange)="queries.push($event)"
      (itemSelect)="selections.push($event)"
      (scopeChange)="scopeChanges.push($event)"
      (openedChange)="openedChanges.push($event)"
    >
    </lib-search-action>
  `,
})
class HostComponent {
  public readonly groups: WritableSignal<SearchActionGroup[]> = signal(GROUPS);
  public readonly scopes: WritableSignal<SearchActionScope[]> = signal(SCOPES);
  public readonly debounce: WritableSignal<number> = signal(0);
  public readonly minChars: WritableSignal<number> = signal(1);
  public readonly maxPerGroup: WritableSignal<number> = signal(5);
  public readonly labels: WritableSignal<Partial<SearchActionLabels>> = signal({});
  public readonly disabled: WritableSignal<boolean> = signal(false);
  public readonly shortcut: WritableSignal<string> = signal('ctrl+k');
  public readonly queries: SearchActionQuery[] = [];
  public readonly selections: SearchActionSelection[] = [];
  public readonly scopeChanges: (string | null)[] = [];
  public readonly openedChanges: boolean[] = [];
}

@Component({
  imports: [SearchActionComponent],
  template: `
    <lib-search-action [groups]="groups" [debounce]="0">
      <p searchActionEmpty class="custom-empty">Nothing here</p>
      <ng-template #item let-item let-query="query">
        <span class="custom-row">{{ item.label }} / {{ query }}</span>
      </ng-template>
    </lib-search-action>
  `,
})
class TemplateHostComponent {
  public readonly groups: SearchActionGroup[] = GROUPS;
}

describe('SearchActionComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const input = (): HTMLInputElement => document.querySelector<HTMLInputElement>('input[role="combobox"]')!;
  const listbox = (): HTMLElement | null => document.querySelector<HTMLElement>('[role="listbox"]');
  const options = (): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
  const live = (): string => document.querySelector('.lib-search-action-live')?.textContent?.trim() ?? '';
  const activeLabel = (): string | undefined =>
    document.getElementById(input().getAttribute('aria-activedescendant') ?? '')?.textContent?.trim();

  const key = async (
    keyName: string,
    init: KeyboardEventInit = {},
    target: EventTarget = input(),
  ): Promise<KeyboardEvent> => {
    const event: KeyboardEvent = new KeyboardEvent('keydown', {
      key: keyName,
      bubbles: true,
      cancelable: true,
      ...init,
    });
    target.dispatchEvent(event);
    await fixture.whenStable();
    return event;
  };

  const type = async (value: string): Promise<void> => {
    input().value = value;
    input().dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
  };

  const open = async (): Promise<void> => {
    input().focus();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent, TemplateHostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    fixture.destroy();
  });

  describe('field', () => {
    it('is a collapsed combobox named by the placeholder until it is focused', () => {
      expect(input().getAttribute('aria-expanded')).toBe('false');
      expect(input().getAttribute('aria-autocomplete')).toBe('list');
      expect(input().getAttribute('aria-label')).toBe('Search or run a command');
      expect(input().getAttribute('aria-controls')).toBeNull();
      expect(input().getAttribute('aria-keyshortcuts')).toBe('Control+K /');
      expect(listbox()).toBeNull();
    });

    it('shows the shortcut, and Esc while open', async () => {
      const kbd = (): string | undefined =>
        fixture.nativeElement.querySelector('.lib-search-action-field .lib-search-action-kbd')?.textContent?.trim();
      expect(kbd()).toBe('Ctrl K');
      await open();
      expect(kbd()).toBe('Esc');
    });

    it('opens on focus and points the combobox at a grouped listbox', async () => {
      await open();

      expect(input().getAttribute('aria-expanded')).toBe('true');
      expect(input().getAttribute('aria-controls')).toBe(listbox()!.id);
      const groups: HTMLElement[] = Array.from(listbox()!.querySelectorAll<HTMLElement>('[role="group"]'));
      expect(
        groups.map((group: HTMLElement) =>
          document.getElementById(group.getAttribute('aria-labelledby')!)?.textContent?.trim(),
        ),
      ).toEqual(['Records', 'Actions', 'Recent']);
      expect(options().length).toBe(5);
      expect(activeLabel()).toContain('Harbor Expansion');
      expect(host.openedChanges).toEqual([true]);
    });

    it('marks disabled rows and leaves the others selectable', async () => {
      await open();

      expect(options()[3].getAttribute('aria-disabled')).toBe('true');
      expect(options()[0].getAttribute('aria-disabled')).toBeNull();
      expect(options()[0].getAttribute('aria-selected')).toBe('true');
      expect(options()[1].getAttribute('aria-selected')).toBe('false');
    });
  });

  describe('keyboard', () => {
    it('moves with the arrows, skips disabled rows and wraps at both ends', async () => {
      await open();

      await key('ArrowDown');
      expect(activeLabel()).toContain('Harbor dredging');
      await key('ArrowDown');
      expect(activeLabel()).toContain('Export Harbor');
      await key('ArrowDown');
      expect(activeLabel()).toContain('Harbor schedule');
      await key('ArrowDown');
      expect(activeLabel()).toContain('Harbor Expansion');
      await key('ArrowUp');
      expect(activeLabel()).toContain('Harbor schedule');
    });

    it('jumps to the ends with Home and End', async () => {
      await open();

      await key('End');
      expect(activeLabel()).toContain('Harbor schedule');
      await key('Home');
      expect(activeLabel()).toContain('Harbor Expansion');
    });

    it('jumps between groups with Tab and lets Tab leave after the last one', async () => {
      await open();

      expect((await key('Tab')).defaultPrevented).toBe(true);
      expect(activeLabel()).toContain('Export Harbor');
      expect((await key('Tab')).defaultPrevented).toBe(true);
      expect(activeLabel()).toContain('Harbor schedule');
      expect((await key('Tab')).defaultPrevented).toBe(false);

      expect((await key('Tab', { shiftKey: true })).defaultPrevented).toBe(true);
      expect(activeLabel()).toContain('Export Harbor');
    });

    it('opens with ArrowDown after it was closed', async () => {
      await open();
      await key('Escape');
      expect(input().getAttribute('aria-expanded')).toBe('false');

      await key('ArrowDown');
      expect(input().getAttribute('aria-expanded')).toBe('true');
    });

    it('selects with Enter, and into a new tab with Ctrl+Enter', async () => {
      await open();
      await key('ArrowDown');
      await key('Enter');

      expect(host.selections).toEqual([{ item: GROUPS[0].items[1], groupId: 'records', newTab: false }]);
      expect(input().getAttribute('aria-expanded')).toBe('false');

      await key('ArrowDown');
      await key('Enter', { ctrlKey: true });
      expect(host.selections[1]).toEqual({ item: GROUPS[0].items[0], groupId: 'records', newTab: true });
    });

    it('selects with a click, and Ctrl+click asks for a new tab', async () => {
      await open();
      options()[2].dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }));
      await fixture.whenStable();

      expect(host.selections).toEqual([{ item: GROUPS[1].items[0], groupId: 'actions', newTab: true }]);
    });

    it('ignores a click on a disabled row', async () => {
      await open();
      options()[3].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await fixture.whenStable();

      expect(host.selections).toEqual([]);
    });

    it('clears on the first Esc and closes on the second', async () => {
      await open();
      await type('harb');

      await key('Escape');
      expect(input().value).toBe('');
      expect(input().getAttribute('aria-expanded')).toBe('true');
      expect(host.queries.at(-1)).toEqual({ query: '', scopeId: null });

      await key('Escape');
      expect(input().getAttribute('aria-expanded')).toBe('false');
      expect(host.openedChanges).toEqual([true, false]);
    });

    it('lets Esc through when there is nothing to clear or close', async () => {
      const event: KeyboardEvent = await key('Escape');
      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe('shortcut', () => {
    it('focuses the field with the shortcut and returns focus on the second Esc', async () => {
      const outside: HTMLButtonElement = document.getElementById('outside') as HTMLButtonElement;
      outside.focus();

      await key('k', { ctrlKey: true }, outside);
      expect(document.activeElement).toBe(input());
      expect(input().getAttribute('aria-expanded')).toBe('true');

      await key('Escape');
      expect(document.activeElement).toBe(outside);
    });

    it('focuses the field with / outside other fields only', async () => {
      const other: HTMLInputElement = document.getElementById('other-field') as HTMLInputElement;
      other.focus();
      expect((await key('/', {}, other)).defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(other);

      await key('/', {}, document.body);
      expect(document.activeElement).toBe(input());
    });

    it('does nothing when the shortcut is off or the field is disabled', async () => {
      host.shortcut.set('');
      await fixture.whenStable();
      expect(input().getAttribute('aria-keyshortcuts')).toBe('/');
      await key('k', { ctrlKey: true }, document.body);
      expect(document.activeElement).not.toBe(input());

      host.disabled.set(true);
      await fixture.whenStable();
      await key('/', {}, document.body);
      expect(document.activeElement).not.toBe(input());
      expect(input().disabled).toBe(true);
    });
  });

  describe('query', () => {
    it('emits the trimmed query once, after the debounce', async () => {
      host.debounce.set(20);
      await fixture.whenStable();
      await open();

      await type('ha');
      await type('harb ');
      expect(host.queries).toEqual([]);

      await new Promise((resolve: (value: unknown) => void) => setTimeout(resolve, 40));
      expect(host.queries).toEqual([{ query: 'harb', scopeId: null }]);
    });

    it('emits setQuery at once and cancels a typed query still waiting out the debounce', async () => {
      host.debounce.set(50);
      await fixture.whenStable();
      await open();
      await type('ha');
      expect(host.queries).toEqual([]);

      const search: SearchActionComponent = fixture.debugElement.query(
        By.directive(SearchActionComponent),
      ).componentInstance;
      search.setQuery('harbor');
      await fixture.whenStable();
      expect(host.queries).toEqual([{ query: 'harbor', scopeId: null }]);

      await new Promise((resolve: (value: unknown) => void) => setTimeout(resolve, 100));
      expect(host.queries).toEqual([{ query: 'harbor', scopeId: null }]);
      expect(input().value).toBe('harbor');
    });

    it('waits for minChars, but always reports a cleared field', async () => {
      host.minChars.set(3);
      await fixture.whenStable();
      await open();

      await type('ha');
      expect(host.queries).toEqual([]);
      await type('har');
      expect(host.queries).toEqual([{ query: 'har', scopeId: null }]);
      await type('');
      expect(host.queries.at(-1)).toEqual({ query: '', scopeId: null });
    });

    it('marks the match in bold and underline, not by colour alone', async () => {
      await open();
      await type('harb');

      const marks: string[] = Array.from(options()[0].querySelectorAll('mark')).map(
        (mark: Element) => mark.textContent!,
      );
      expect(marks).toEqual(['Harb']);
    });

    it('shows at most maxPerGroup rows and says how many more there are', async () => {
      host.maxPerGroup.set(1);
      host.groups.set([{ ...GROUPS[0], total: 12 }]);
      await fixture.whenStable();
      await open();

      expect(options().length).toBe(1);
      expect(listbox()!.textContent).toContain('+11 more');
    });

    it('announces the result count', async () => {
      await open();
      await type('harb');

      expect(live()).toBe('5 results');
    });

    it('shows and announces the empty state, with a way to replace it', async () => {
      host.groups.set([]);
      await fixture.whenStable();
      await open();
      await type('xqzt');

      // No listbox to control, so the combobox reports collapsed; the block is shown and announced.
      expect(listbox()).toBeNull();
      expect(input().getAttribute('aria-expanded')).toBe('false');
      expect(input().getAttribute('aria-controls')).toBeNull();
      expect(document.querySelector('.lib-search-action-empty')?.textContent).toContain('No results for “xqzt”');
      expect(live()).toBe('No results for “xqzt”');
    });

    it('marks the listbox busy and announces searching while a group loads', async () => {
      host.groups.set([{ id: 'records', label: 'Records', items: [], loading: true }, GROUPS[1]]);
      await fixture.whenStable();
      await open();
      await type('exp');

      expect(listbox()!.getAttribute('aria-busy')).toBe('true');
      expect(live()).toBe('Searching…');
      expect(document.querySelectorAll('.lib-search-action-option.is-placeholder').length).toBe(2);
      expect(activeLabel()).toContain('Export Harbor');
    });

    it('uses the labels it is given and keeps the defaults for the rest', async () => {
      host.labels.set({ resultCount: (count: number) => `${count} resultados` });
      await fixture.whenStable();
      await open();
      await type('harb');

      expect(live()).toBe('5 resultados');
      expect(document.querySelector('.lib-search-action-footer')?.textContent).toContain('next group');
    });
  });

  describe('scopes', () => {
    it('turns a scope on with its prefix and off with Backspace in the empty field', async () => {
      await open();
      await type('>');

      expect(input().value).toBe('');
      expect(host.scopeChanges).toEqual(['actions']);
      expect(host.queries.at(-1)).toEqual({ query: '', scopeId: 'actions' });
      expect(document.getElementById(input().getAttribute('aria-describedby')!)?.textContent).toBe('Actions');
      expect(fixture.nativeElement.querySelector('.lib-search-action-icon').classList).toContain('fa-bolt');

      await type('exp');
      expect(host.queries.at(-1)).toEqual({ query: 'exp', scopeId: 'actions' });

      await type('');
      await key('Backspace');
      expect(host.scopeChanges).toEqual(['actions', null]);
      expect(input().getAttribute('aria-describedby')).toBeNull();
    });

    it('shows every row of a group while a scope is on', async () => {
      host.maxPerGroup.set(1);
      await fixture.whenStable();
      await open();
      expect(options().length).toBe(3);

      const chips: HTMLButtonElement[] = Array.from(
        document.querySelectorAll<HTMLButtonElement>('.lib-search-action-chip'),
      );
      expect(chips.map((chip: HTMLButtonElement) => chip.textContent?.trim().replace(/\s+/g, ' '))).toEqual([
        'All',
        'Records 2',
        'Actions',
      ]);
      expect(chips[0].getAttribute('aria-pressed')).toBe('true');

      chips[1].click();
      await fixture.whenStable();
      expect(options().length).toBe(5);
      expect(host.scopeChanges).toEqual(['records']);
      expect(
        document.querySelectorAll<HTMLButtonElement>('.lib-search-action-chip')[1].getAttribute('aria-pressed'),
      ).toBe('true');
    });
  });

  describe('closing', () => {
    it('closes when focus leaves for another element', async () => {
      await open();
      const outside: HTMLButtonElement = document.getElementById('outside') as HTMLButtonElement;
      input().dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: outside }));
      await fixture.whenStable();

      expect(input().getAttribute('aria-expanded')).toBe('false');
    });

    it('stays open when focus moves inside the popup', async () => {
      await open();
      input().dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: options()[0] }));
      await fixture.whenStable();

      expect(input().getAttribute('aria-expanded')).toBe('true');
    });
  });

  it('renders the #item template and the empty slot in place of the defaults', async () => {
    const templateFixture: ComponentFixture<TemplateHostComponent> = TestBed.createComponent(TemplateHostComponent);
    await templateFixture.whenStable();
    const field: HTMLInputElement = templateFixture.nativeElement.querySelector('input');
    field.focus();
    field.value = 'ha';
    field.dispatchEvent(new Event('input'));
    await templateFixture.whenStable();

    expect(document.querySelector('.custom-row')?.textContent).toBe('Harbor Expansion / ha');

    templateFixture.componentInstance.groups = [];
    field.value = 'xqzt';
    field.dispatchEvent(new Event('input'));
    await templateFixture.whenStable();
    expect(document.querySelector('.custom-empty')?.textContent).toBe('Nothing here');
    templateFixture.destroy();
  });
});

@Component({
  imports: [SearchActionComponent],
  template: `
    <lib-search-action
      #searchField
      [groups]="groups()"
      [scopes]="scopes"
      [debounce]="0"
      [compactBelow]="sheetBelow()"
      [sheetBelow]="sheetBelow()"
      (queryChange)="queries.push($event)"
      (scopeChange)="scopeChanges.push($event)"
    >
      <div searchActionEmpty>
        <button type="button" class="empty-action" (click)="searchField.setQuery('', 'actions')">
          Show all actions
        </button>
      </div>
      <div searchActionFooter>
        <button type="button" class="footer-first">Help</button>
        <a href="#settings" class="footer-second">Settings</a>
      </div>
    </lib-search-action>
    <span>Not focusable</span>
    <button type="button" class="after">After the search</button>
  `,
})
class SlotHostComponent {
  public readonly sheetBelow: WritableSignal<number> = signal(0);
  public readonly groups: WritableSignal<SearchActionGroup[]> = signal([GROUPS[0]]);
  public readonly scopes: SearchActionScope[] = SCOPES;
  public readonly queries: SearchActionQuery[] = [];
  public readonly scopeChanges: (string | null)[] = [];
  public readonly search: Signal<SearchActionComponent> = viewChild.required(SearchActionComponent);
}

describe('SearchActionComponent slot keyboard', () => {
  let fixture: ComponentFixture<SlotHostComponent>;

  const input = (): HTMLInputElement => document.querySelector<HTMLInputElement>('input[role="combobox"]')!;
  const byClass = (name: string): HTMLElement => document.querySelector<HTMLElement>(`.${name}`)!;
  const key = async (keyName: string, init: KeyboardEventInit = {}): Promise<KeyboardEvent> => {
    const event: KeyboardEvent = new KeyboardEvent('keydown', {
      key: keyName,
      bubbles: true,
      cancelable: true,
      ...init,
    });
    (document.activeElement ?? document.body).dispatchEvent(event);
    await fixture.whenStable();
    return event;
  };

  beforeEach(async () => {
    // jsdom has no layout, so the CDK checker would find nothing visible. Tab order is what is under test.
    await TestBed.configureTestingModule({
      imports: [SlotHostComponent],
      providers: [
        {
          provide: InteractivityChecker,
          useValue: {
            isFocusable: (element: HTMLElement): boolean => !element.hasAttribute('disabled'),
            isTabbable: (element: HTMLElement): boolean => element.tabIndex >= 0,
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(SlotHostComponent);
    await fixture.whenStable();
    input().focus();
    await fixture.whenStable();
  });

  afterEach(() => fixture.destroy());

  it('tabs from the field into the footer slot, through it, and on to the page after the component', async () => {
    expect((await key('Tab')).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(byClass('footer-first'));

    await key('Tab');
    expect(document.activeElement).toBe(byClass('footer-second'));

    await key('Tab');
    expect(document.activeElement).toBe(byClass('after'));
    expect(input().getAttribute('aria-expanded')).toBe('false');
  });

  describe('in the full-screen sheet', () => {
    beforeEach(() => {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: (): Partial<MediaQueryList> => ({
          matches: true,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        }),
      });
    });

    afterEach(() => {
      delete (window as { matchMedia?: unknown }).matchMedia;
    });

    it('leaves Tab to the focus trap, from the field and from the slot', async () => {
      fixture.componentInstance.groups.set([]);
      fixture.componentInstance.sheetBelow.set(100000);
      await fixture.whenStable();
      document.querySelector<HTMLButtonElement>('.lib-search-action-trigger')!.click();
      await fixture.whenStable();
      await fixture.whenStable();
      input().value = 'xqzt';
      input().dispatchEvent(new Event('input', { bubbles: true }));
      await fixture.whenStable();
      expect(document.querySelector('[role="dialog"] .empty-action')).not.toBeNull();

      expect((await key('Tab')).defaultPrevented).toBe(false);
      byClass('empty-action').focus();
      expect((await key('Tab')).defaultPrevented).toBe(false);
      expect((await key('Tab', { shiftKey: true })).defaultPrevented).toBe(false);
    });
  });

  it('goes back with Shift+Tab, from the first slot element to the field', async () => {
    await key('Tab');
    await key('Tab');
    await key('Tab', { shiftKey: true });
    expect(document.activeElement).toBe(byClass('footer-first'));

    await key('Tab', { shiftKey: true });
    expect(document.activeElement).toBe(input());
  });

  it('still lets Shift+Tab from the field leave, as before', async () => {
    expect((await key('Tab', { shiftKey: true })).defaultPrevented).toBe(false);
  });

  it('returns to the field on Esc and keeps the text', async () => {
    input().value = 'harb';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    await key('Tab');
    expect(document.activeElement).toBe(byClass('footer-first'));

    const escape: KeyboardEvent = await key('Escape');
    expect(escape.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(input());
    expect(input().value).toBe('harb');
    expect(input().getAttribute('aria-expanded')).toBe('true');
  });

  it('reaches a button in the empty-state slot when nothing matches', async () => {
    fixture.componentInstance.groups.set([]);
    input().value = 'xqzt';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();

    await key('Tab');
    expect(document.activeElement).toBe(byClass('empty-action'));
    await key('Tab');
    expect(document.activeElement).toBe(byClass('footer-first'));
  });

  describe('setQuery and setScope', () => {
    const host = (): SlotHostComponent => fixture.componentInstance;

    it('sets the text and scope from a slot button, emits once, and keeps the results open with focus in the field', async () => {
      host().groups.set([]);
      input().value = 'xqzt';
      input().dispatchEvent(new Event('input', { bubbles: true }));
      await fixture.whenStable();
      const before: number = host().queries.length;

      await key('Tab');
      expect(document.activeElement).toBe(byClass('empty-action'));
      byClass('empty-action').click();
      host().groups.set([GROUPS[1]]);
      await fixture.whenStable();

      expect(host().queries.slice(before)).toEqual([{ query: '', scopeId: 'actions' }]);
      expect(host().scopeChanges).toEqual(['actions']);
      expect(input().value).toBe('');
      expect(document.activeElement).toBe(input());
      expect(input().getAttribute('aria-expanded')).toBe('true');
      expect(document.getElementById(input().getAttribute('aria-describedby')!)?.textContent).toBe('Actions');

      // The arrows work at once: the first enabled action is active, and the disabled one is skipped.
      const active = (): string | undefined =>
        document.getElementById(input().getAttribute('aria-activedescendant') ?? '')?.textContent?.trim();
      expect(active()).toContain('Export Harbor');
      await key('ArrowDown');
      expect(active()).toContain('Export Harbor');
    });

    it('keeps the scope when setQuery leaves it out, and setScope(null) returns to all', async () => {
      host().search().setScope('actions');
      await fixture.whenStable();
      host().search().setQuery('exp');
      await fixture.whenStable();
      expect(host().queries.at(-1)).toEqual({ query: 'exp', scopeId: 'actions' });
      expect(input().value).toBe('exp');

      host().search().setScope(null);
      await fixture.whenStable();
      expect(host().queries.at(-1)).toEqual({ query: 'exp', scopeId: null });
      expect(host().scopeChanges).toEqual(['actions', null]);
    });

    it('does not take focus when called while focus is elsewhere on the page', async () => {
      input().blur();
      document.body.focus();
      host().search().setQuery('harb', 'records');
      await fixture.whenStable();

      expect(document.activeElement).not.toBe(input());
      expect(host().queries.at(-1)).toEqual({ query: 'harb', scopeId: 'records' });
      expect(input().value).toBe('harb');
    });
  });

  it('closes when focus leaves the slot for the page', async () => {
    await key('Tab');
    byClass('footer-first').dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }));
    await fixture.whenStable();

    expect(input().getAttribute('aria-expanded')).toBe('false');
  });
});

describe('SearchActionComponent on narrow screens', () => {
  let width: number;

  beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string): Partial<MediaQueryList> => ({
        matches: width <= Number(/max-width: ([\d.]+)px/.exec(query)?.[1]),
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }),
    });
  });

  afterEach(() => {
    delete (window as { matchMedia?: unknown }).matchMedia;
  });

  const render = async (): Promise<ComponentFixture<HostComponent>> => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    const fixture: ComponentFixture<HostComponent> = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    return fixture;
  };

  it('collapses to an icon button that opens the field in a popover', async () => {
    width = 900;
    const fixture: ComponentFixture<HostComponent> = await render();
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('.lib-search-action-trigger');

    expect(fixture.nativeElement.querySelector('input[role="combobox"]')).toBeNull();
    expect(trigger.getAttribute('aria-label')).toBe('Search or run a command (Ctrl K)');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    trigger.click();
    await fixture.whenStable();
    await fixture.whenStable();

    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelector('.lib-search-action-popover.is-compact input[role="combobox"]')).not.toBeNull();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    fixture.destroy();
  });

  it('opens a full-screen modal sheet below sheetBelow and closes it with the back button', async () => {
    width = 375;
    const fixture: ComponentFixture<HostComponent> = await render();
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('.lib-search-action-trigger');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');

    trigger.click();
    await fixture.whenStable();
    await fixture.whenStable();

    const sheet: HTMLElement = document.querySelector('[role="dialog"]')!;
    expect(sheet.getAttribute('aria-modal')).toBe('true');
    expect(sheet.querySelector('input[role="combobox"]')).not.toBeNull();
    expect(sheet.querySelector('.lib-search-action-footer')).toBeNull();

    sheet.querySelector<HTMLButtonElement>('.lib-search-action-back')!.click();
    await fixture.whenStable();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(fixture.componentInstance.openedChanges).toEqual([true, false]);
    fixture.destroy();
  });

  it('returns focus to the icon button when the click did not focus it, as in Safari', async () => {
    width = 900;
    const fixture: ComponentFixture<HostComponent> = await render();
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('.lib-search-action-trigger');
    (document.activeElement as HTMLElement | null)?.blur();
    expect(document.activeElement).toBe(document.body);

    trigger.click();
    await fixture.whenStable();
    await fixture.whenStable();
    const field: HTMLInputElement = document.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await fixture.whenStable();
    await fixture.whenStable();

    expect(document.activeElement).toBe(trigger);
    fixture.destroy();
  });

  it('selects the earlier text when the sheet opens again, so typing replaces it', async () => {
    width = 375;
    const fixture: ComponentFixture<HostComponent> = await render();
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('.lib-search-action-trigger');
    trigger.click();
    await fixture.whenStable();
    await fixture.whenStable();
    const first: HTMLInputElement = document.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    first.value = 'harb';
    first.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    document.querySelector<HTMLButtonElement>('.lib-search-action-back')!.click();
    await fixture.whenStable();

    trigger.click();
    await fixture.whenStable();
    await fixture.whenStable();
    const reopened: HTMLInputElement = document.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    expect(document.activeElement).toBe(reopened);
    expect(reopened.value).toBe('harb');
    expect([reopened.selectionStart, reopened.selectionEnd]).toEqual([0, 4]);
    fixture.destroy();
  });

  it('puts the live region inside the sheet while it is open, so aria-modal does not hide it', async () => {
    width = 375;
    const fixture: ComponentFixture<HostComponent> = await render();
    fixture.nativeElement.querySelector('.lib-search-action-trigger').click();
    await fixture.whenStable();
    await fixture.whenStable();

    const regions: HTMLElement[] = Array.from(document.querySelectorAll<HTMLElement>('.lib-search-action-live'));
    expect(regions).toHaveLength(1);
    expect(regions[0].closest('[role="dialog"]')).not.toBeNull();
    fixture.destroy();
  });

  it('closes the sheet with Esc from its back button and returns focus to the icon button', async () => {
    width = 375;
    const fixture: ComponentFixture<HostComponent> = await render();
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('.lib-search-action-trigger');
    trigger.click();
    await fixture.whenStable();
    await fixture.whenStable();

    const back: HTMLButtonElement = document.querySelector<HTMLButtonElement>('.lib-search-action-back')!;
    back.focus();
    back.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await fixture.whenStable();
    await fixture.whenStable();

    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(fixture.nativeElement.querySelector('.lib-search-action-live')).not.toBeNull();
    fixture.destroy();
  });
});

describe('highlightSegments', () => {
  it('splits every case-insensitive occurrence', () => {
    expect(highlightSegments('Harbor harbour', 'HAR')).toEqual([
      { text: 'Har', match: true },
      { text: 'bor ', match: false },
      { text: 'har', match: true },
      { text: 'bour', match: false },
    ]);
  });

  it('returns the whole text when the query is blank', () => {
    expect(highlightSegments('Harbor', '  ')).toEqual([{ text: 'Harbor', match: false }]);
  });
});
