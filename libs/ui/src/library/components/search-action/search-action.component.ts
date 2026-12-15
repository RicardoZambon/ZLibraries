import { CdkTrapFocus, InteractivityChecker } from '@angular/cdk/a11y';
import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition } from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  InputSignal,
  linkedSignal,
  output,
  OutputEmitterRef,
  Signal,
  signal,
  TemplateRef,
  viewChild,
  WritableSignal,
} from '@angular/core';
import { POPOVER_PANE_CLASS, readPopoverOffset, withPopoverOffset } from '../../helpers/popover-overlay';
import { SkeletonComponent } from '../skeleton/skeleton.component';
import {
  SEARCH_ACTION_DEFAULT_LABELS,
  SearchActionGroup,
  SearchActionItem,
  SearchActionLabels,
  SearchActionQuery,
  SearchActionScope,
  SearchActionSelection,
} from './search-action.models';

/** The context of the `#item` template: the item, the current query, and whether the row is active. */
export interface SearchActionItemContext {
  /** The item, also available as `let-item`. */
  $implicit: SearchActionItem;
  /** The query as typed, for your own highlighting. */
  query: string;
  /** The row is the one the arrow keys are on. */
  active: boolean;
}

/** How the component draws itself at the current viewport width. */
type SearchActionMode = 'inline' | 'compact' | 'sheet';

/** A piece of a label: matched text is drawn in bold and underlined. */
interface LabelSegment {
  text: string;
  match: boolean;
}

/** One option row as the template draws it. */
interface ViewOption {
  item: SearchActionItem;
  groupId: string;
  id: string;
  /** Position in the flat list of rendered options, which the arrow keys walk. */
  index: number;
  segments: LabelSegment[];
}

/** One group as the template draws it. */
interface ViewGroup {
  group: SearchActionGroup;
  headerId: string;
  options: ViewOption[];
  /** Results the group has beyond the rows it shows. */
  hidden: number;
}

/** A parsed `shortcut` input. */
interface ParsedShortcut {
  key: string;
  ctrl: boolean;
  meta: boolean;
  alt: boolean;
  shift: boolean;
}

let nextId = 0;

/** The slots whose content joins the field's Tab order. */
const SLOT_SELECTORS: string[] = ['.lib-search-action-empty', '.lib-search-action-footer'];

/** What the browser itself would put in the Tab order. */
const FOCUSABLE: string[] = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
];

/** Popup positions under the field: aligned to its start, then to its end, then above it. The gap
    to the field is `--popover-offset`, read when the popup opens. */
const INLINE_POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
  { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top' },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' },
];

/** The compact popover covers the icon button and grows away from the edge it sits on. */
const COMPACT_POSITIONS: ConnectedPosition[] = [
  { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'top' },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'top' },
];

/**
 * A combined search and command field for an application toolbar. The user types to find records
 * and actions; the app answers `queryChange` by refilling `groups`. Ctrl+K (⌘K on Apple) or `/`
 * focuses it from anywhere.
 *
 * Below `compactBelow` pixels of viewport width it shrinks to an icon button that opens the field
 * in a popover; below `sheetBelow` the button opens a full-screen sheet.
 *
 * The field is a combobox and the results a grouped listbox. Focus stays in the field while the
 * arrow keys move through the results, and a polite live region announces how many there are.
 */
@Component({
  selector: 'lib-search-action',
  templateUrl: './search-action.component.html',
  styleUrls: ['./search-action.component.scss'],
  imports: [CdkConnectedOverlay, CdkOverlayOrigin, CdkTrapFocus, NgTemplateOutlet, SkeletonComponent],
  host: {
    class: 'lib-search-action',
    '[class.is-open]': 'opened()',
    '[class.is-disabled]': 'disabled()',
    '[class.mode-inline]': "mode() === 'inline'",
    '[class.mode-compact]': "mode() !== 'inline'",
    '(document:keydown)': 'onDocumentKeydown($event)',
  },
})
export class SearchActionComponent {
  //#region Inputs
  /** The result groups to show, such as records, actions and recent. Refill it on `queryChange`. Defaults to none. */
  public readonly groups: InputSignal<SearchActionGroup[]> = input<SearchActionGroup[]>([]);

  /**
   * Filters the user can put on the search, shown as chips above the results. A scope with a
   * `prefix` turns on when that character is typed first. Defaults to none.
   */
  public readonly scopes: InputSignal<SearchActionScope[]> = input<SearchActionScope[]>([]);

  /** Text shown in the empty field. Defaults to `Search or run a command`. */
  public readonly placeholder: InputSignal<string> = input('Search or run a command');

  /** Accessible name of the field, the listbox and the icon button. Defaults to the placeholder. */
  public readonly ariaLabel: InputSignal<string> = input('');

  /**
   * The key combination that focuses the field from anywhere, such as `mod+k` or `mod+shift+f`.
   * `mod` is ⌘ on Apple platforms and Ctrl elsewhere. An empty string turns it off. Defaults to
   * `mod+k`.
   */
  public readonly shortcut: InputSignal<string> = input('mod+k');

  /** `/` also focuses the field, unless the user is typing in another field. Defaults to `true`. */
  public readonly slashFocus: InputSignal<boolean> = input(true);

  /** Milliseconds to wait after the last keystroke before `queryChange`. Defaults to `200`. */
  public readonly debounce: InputSignal<number> = input(200);

  /**
   * Fewest characters before `queryChange` fires. Clearing the field always fires it, with an empty
   * query. Defaults to `1`.
   */
  public readonly minChars: InputSignal<number> = input(1);

  /**
   * Most rows a group shows while no scope is on. A scope shows all of its rows. `0` shows all.
   * Defaults to `5`.
   */
  public readonly maxPerGroup: InputSignal<number> = input(5);

  /** Below this viewport width, in pixels, the field collapses to an icon button. `0` turns it off. Defaults to `1024`. */
  public readonly compactBelow: InputSignal<number> = input(1024);

  /** Below this viewport width, in pixels, the field opens as a full-screen sheet. `0` turns it off. Defaults to `768`. */
  public readonly sheetBelow: InputSignal<number> = input(768);

  /** Disables the field and its shortcut. Defaults to `false`. */
  public readonly disabled: InputSignal<boolean> = input(false);

  /**
   * The texts the component shows and announces. Pass only the keys you translate; the rest keep
   * their English defaults (`SEARCH_ACTION_DEFAULT_LABELS`). Defaults to `{}`.
   */
  public readonly labels: InputSignal<Partial<SearchActionLabels>> = input<Partial<SearchActionLabels>>({});
  //#endregion

  //#region Outputs
  /** The query or scope changed, after `debounce`. Search and refill `groups`. */
  public readonly queryChange: OutputEmitterRef<SearchActionQuery> = output<SearchActionQuery>();

  /** The user chose a row, with Enter or a click. `newTab` is set for Ctrl+Enter, ⌘+Enter or a Ctrl/⌘ click. */
  public readonly itemSelect: OutputEmitterRef<SearchActionSelection> = output<SearchActionSelection>();

  /** The user turned a scope on, or off (`null`). */
  public readonly scopeChange: OutputEmitterRef<string | null> = output<string | null>();

  /** The results opened or closed. */
  public readonly openedChange: OutputEmitterRef<boolean> = output<boolean>();
  //#endregion

  //#region Properties
  protected readonly baseId: string = `lib-search-action-${nextId++}`;
  protected readonly inputId: string = `${this.baseId}-input`;
  protected readonly listboxId: string = `${this.baseId}-listbox`;
  protected readonly surfaceId: string = `${this.baseId}-surface`;
  protected readonly scopePillId: string = `${this.baseId}-scope`;
  protected readonly compactPositions: ConnectedPosition[] = COMPACT_POSITIONS;
  protected readonly popoverPaneClass: string = POPOVER_PANE_CLASS;

  /** A custom row, declared as `<ng-template #item let-item let-query="query">`. */
  protected readonly itemTemplate: Signal<TemplateRef<SearchActionItemContext> | undefined> =
    contentChild<TemplateRef<SearchActionItemContext>>('item');

  private readonly trigger: Signal<ElementRef<HTMLButtonElement> | undefined> =
    viewChild<ElementRef<HTMLButtonElement>>('trigger');

  protected readonly query: WritableSignal<string> = signal('');
  protected readonly activeScopeId: WritableSignal<string | null> = signal(null);
  protected readonly opened: WritableSignal<boolean> = signal(false);
  /** A keystroke is waiting out the debounce. Holds back "no results" until the app has answered. */
  protected readonly pending: WritableSignal<boolean> = signal(false);

  private readonly narrowerThanCompact: WritableSignal<boolean> = signal(false);
  private readonly narrowerThanSheet: WritableSignal<boolean> = signal(false);

  protected readonly mode: Signal<SearchActionMode> = computed(() => {
    if (this.narrowerThanSheet()) {
      return 'sheet';
    }
    return this.narrowerThanCompact() ? 'compact' : 'inline';
  });

  protected readonly text: Signal<SearchActionLabels> = computed(() => ({
    ...SEARCH_ACTION_DEFAULT_LABELS,
    ...this.labels(),
  }));

  protected readonly accessibleName: Signal<string> = computed(() => this.ariaLabel() || this.placeholder());

  protected readonly activeScope: Signal<SearchActionScope | undefined> = computed(() =>
    this.scopes().find((scope: SearchActionScope) => scope.id === this.activeScopeId()),
  );

  protected readonly fieldIcon: Signal<string> = computed(
    () => this.activeScope()?.icon ?? 'fa-solid fa-magnifying-glass',
  );

  protected readonly view: Signal<ViewGroup[]> = computed(() => {
    const limit: number = this.activeScopeId() === null ? this.maxPerGroup() : 0;
    const query: string = this.query().trim();
    let index = 0;

    return this.groups()
      .filter((group: SearchActionGroup) => group.items.length > 0 || group.loading)
      .map((group: SearchActionGroup, groupIndex: number) => {
        const shown: SearchActionItem[] = limit > 0 ? group.items.slice(0, limit) : group.items;
        const options: ViewOption[] = shown.map((item: SearchActionItem, itemIndex: number) => ({
          item,
          groupId: group.id,
          id: `${this.baseId}-option-${groupIndex}-${itemIndex}`,
          index: index++,
          segments: highlightSegments(item.label, query),
        }));
        const total: number = group.total ?? group.items.length;

        return {
          group,
          headerId: `${this.baseId}-group-${groupIndex}`,
          options,
          hidden: group.loading ? 0 : Math.max(0, total - shown.length),
        };
      });
  });

  protected readonly options: Signal<ViewOption[]> = computed(() =>
    this.view().flatMap((group: ViewGroup) => group.options),
  );

  /** The row the arrow keys are on. Back to the first enabled row whenever the rows change. */
  protected readonly activeIndex: WritableSignal<number> = linkedSignal(() => nextEnabled(this.options(), -1, 1));

  protected readonly isLoading: Signal<boolean> = computed(() =>
    this.groups().some((group: SearchActionGroup) => group.loading),
  );

  protected readonly hasListbox: Signal<boolean> = computed(() => this.view().length > 0);

  protected readonly showEmpty: Signal<boolean> = computed(() => {
    const length: number = this.query().trim().length;
    return (
      length > 0 && length >= this.minChars() && !this.pending() && !this.isLoading() && this.options().length === 0
    );
  });

  /** The results popup has something to show. */
  protected readonly expanded: Signal<boolean> = computed(
    () => this.opened() && (this.hasListbox() || this.showEmpty()),
  );

  /** The inline popup's positions. The gap is read from `--popover-offset` each time it opens. */
  protected readonly inlinePositions: Signal<ConnectedPosition[]> = computed(() =>
    this.opened() ? withPopoverOffset(INLINE_POSITIONS, readPopoverOffset(this.host.nativeElement)) : INLINE_POSITIONS,
  );

  protected readonly activeOptionId: Signal<string | null> = computed(() =>
    this.expanded() ? (this.options()[this.activeIndex()]?.id ?? null) : null,
  );

  protected readonly announcement: Signal<string> = computed(() => {
    const query: string = this.query().trim();
    if (!this.opened() || !query || this.pending()) {
      return '';
    }
    if (this.isLoading()) {
      return this.text().searching;
    }
    if (this.showEmpty()) {
      return this.text().noResults(query);
    }
    const count: number = this.view().reduce(
      (sum: number, group: ViewGroup) => sum + (group.group.total ?? group.group.items.length),
      0,
    );
    return count > 0 ? this.text().resultCount(count) : '';
  });

  private readonly isApple: boolean =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);

  private readonly parsedShortcut: Signal<ParsedShortcut | null> = computed(() =>
    parseShortcut(this.shortcut(), this.isApple),
  );

  /** The shortcut as the field shows it, e.g. `Ctrl K` or `⌘ K`. Empty when there is none. */
  protected readonly shortcutHint: Signal<string> = computed(() => {
    const parsed: ParsedShortcut | null = this.parsedShortcut();
    if (!parsed || this.disabled()) {
      return '';
    }
    const parts: string[] = [];
    if (parsed.ctrl) parts.push(this.isApple ? '⌃' : 'Ctrl');
    if (parsed.meta) parts.push(this.isApple ? '⌘' : 'Meta');
    if (parsed.alt) parts.push(this.isApple ? '⌥' : 'Alt');
    if (parsed.shift) parts.push(this.isApple ? '⇧' : 'Shift');
    parts.push(parsed.key.length === 1 ? parsed.key.toUpperCase() : parsed.key);
    return parts.join(' ');
  });

  /** The shortcuts in `aria-keyshortcuts` syntax, e.g. `Control+K /`. */
  protected readonly ariaKeyShortcuts: Signal<string | null> = computed(() => {
    if (this.disabled()) {
      return null;
    }
    const parsed: ParsedShortcut | null = this.parsedShortcut();
    const shortcuts: string[] = [];
    if (parsed) {
      const keys: string[] = [];
      if (parsed.ctrl) keys.push('Control');
      if (parsed.meta) keys.push('Meta');
      if (parsed.alt) keys.push('Alt');
      if (parsed.shift) keys.push('Shift');
      keys.push(parsed.key.length === 1 ? parsed.key.toUpperCase() : parsed.key);
      shortcuts.push(keys.join('+'));
    }
    if (this.slashFocus()) {
      shortcuts.push('/');
    }
    return shortcuts.length ? shortcuts.join(' ') : null;
  });

  /** The new-tab keys as the footer shows them. */
  protected readonly newTabHint: string = this.isApple ? '⌘ Enter' : 'Ctrl Enter';

  /** Accessible name of the icon button, with the shortcut when there is one. */
  protected readonly triggerLabel: Signal<string> = computed(() =>
    this.shortcutHint() ? `${this.accessibleName()} (${this.shortcutHint()})` : this.accessibleName(),
  );

  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly interactivity: InteractivityChecker = inject(InteractivityChecker);
  private readonly injector: Injector = inject(Injector);
  private debounceHandle: ReturnType<typeof setTimeout> | undefined;
  private lastEmitted: string | null = null;
  /** Where focus was before the shortcut moved it here. Focus goes back there on close. */
  private returnTarget: HTMLElement | null = null;
  //#endregion

  constructor() {
    effect((onCleanup: (cleanup: () => void) => void) => {
      onCleanup(watchNarrowerThan(this.compactBelow(), this.narrowerThanCompact));
    });
    effect((onCleanup: (cleanup: () => void) => void) => {
      onCleanup(watchNarrowerThan(this.sheetBelow(), this.narrowerThanSheet));
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.debounceHandle));
  }

  //#region Public methods
  /** Opens the results and moves focus into the field, as the shortcut does. */
  public focus(): void {
    if (this.disabled()) {
      return;
    }
    const active: Element | null = typeof document !== 'undefined' ? document.activeElement : null;
    // Never body: Safari does not focus a button on click, so after a click on the icon button the
    // active element is body, and restoring focus there would lose it. close() falls back to the button.
    if (
      active instanceof HTMLElement &&
      active !== document.body &&
      active !== document.documentElement &&
      !this.isInside(active)
    ) {
      this.returnTarget = active;
    }
    this.open();
    const input: HTMLInputElement | null = this.inputElement();
    if (input) {
      input.focus();
      input.select();
    } else {
      // The icon button opens a popover or the sheet, which renders the field afterwards. The text is
      // selected there too, so typing replaces the last query rather than adding to it.
      afterNextRender(
        () => {
          const rendered: HTMLInputElement | null = this.inputElement();
          rendered?.focus();
          rendered?.select();
        },
        { injector: this.injector },
      );
    }
  }

  /**
   * Sets the query from code, as if the user had typed it, and emits `queryChange` at once, without
   * the debounce. Pass `scopeId` to switch scope in the same step (`null` for all); leave it out to
   * keep the current one. A prefix in `text` is taken literally, and `minChars` does not apply. Called from content in the
   * results, such as a button in a slot, it keeps the results open and moves focus to the field.
   */
  public setQuery(text: string, scopeId?: string | null): void {
    const input: HTMLInputElement | null = this.inputElement();
    if (input) {
      input.value = text;
    }
    this.query.set(text);
    if (scopeId !== undefined && scopeId !== this.activeScopeId()) {
      this.activeScopeId.set(scopeId);
      this.scopeChange.emit(scopeId);
    }
    this.keepFocusInField();
    this.emitQuery();
  }

  /**
   * Turns a scope on from code, as its chip does, and emits `scopeChange` and `queryChange`.
   * `null` returns to all. Called from content in the results, it keeps them open and moves focus
   * to the field.
   */
  public setScope(scopeId: string | null): void {
    this.keepFocusInField();
    if (this.activeScopeId() === scopeId) {
      return;
    }
    this.activeScopeId.set(scopeId);
    this.scopeChange.emit(scopeId);
    this.emitQuery();
  }

  /** Closes the results. With `restoreFocus`, focus goes back to where it was before the shortcut. */
  public close(restoreFocus = false): void {
    if (!this.opened()) {
      return;
    }
    this.setOpened(false);
    const target: HTMLElement | null = this.returnTarget;
    this.returnTarget = null;
    if (!restoreFocus) {
      return;
    }
    if (target?.isConnected) {
      target.focus();
    } else if (this.mode() !== 'inline') {
      afterNextRender(() => this.trigger()?.nativeElement.focus(), { injector: this.injector });
    }
  }
  //#endregion

  //#region Event handlers
  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (this.disabled() || event.defaultPrevented) {
      return;
    }
    const parsed: ParsedShortcut | null = this.parsedShortcut();
    const byShortcut: boolean = parsed !== null && matchesShortcut(event, parsed);
    const bySlash: boolean =
      this.slashFocus() &&
      event.key === '/' &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !isEditable(event.target);
    if (byShortcut || bySlash) {
      event.preventDefault();
      this.focus();
    }
  }

  /** Esc anywhere in the sheet, such as on its back button, closes it. The field handles its own Esc first. */
  protected onSheetKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && !event.defaultPrevented) {
      event.preventDefault();
      event.stopPropagation();
      this.close(true);
    }
  }

  /**
   * Tab and Shift+Tab move through the focusable content of the empty-state and footer slots and
   * then back to the field. Esc there returns to the field and keeps the text.
   */
  protected onPanelKeydown(event: KeyboardEvent): void {
    const slots: HTMLElement[] = this.slotFocusables();
    const index: number = slots.indexOf(event.target as HTMLElement);
    if (index === -1) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.inputElement()?.focus();
    } else if (event.key === 'Tab' && !event.altKey && !event.ctrlKey && !event.metaKey) {
      // The sheet's focus trap already cycles through the field, the slots and the back button.
      if (this.mode() === 'sheet') {
        return;
      }
      event.preventDefault();
      const next: HTMLElement | undefined = slots[index + (event.shiftKey ? -1 : 1)];
      if (next) {
        next.focus();
      } else if (event.shiftKey) {
        this.inputElement()?.focus();
      } else {
        this.leaveForward();
      }
    }
  }

  protected onInputFocus(): void {
    this.open();
  }

  protected onInput(event: Event): void {
    const input: HTMLInputElement = event.target as HTMLInputElement;
    let value: string = input.value;

    if (this.activeScopeId() === null && value.length > 0) {
      const scope: SearchActionScope | undefined = this.scopes().find(
        (candidate: SearchActionScope) => !!candidate.prefix && value.startsWith(candidate.prefix),
      );
      if (scope?.prefix) {
        value = value.slice(scope.prefix.length).trimStart();
        input.value = value;
        this.activeScopeId.set(scope.id);
        this.scopeChange.emit(scope.id);
      }
    }

    this.query.set(value);
    this.open();
    this.scheduleQuery();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const options: ViewOption[] = this.options();

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        if (!this.opened()) {
          this.open();
          return;
        }
        const next: number = nextEnabled(options, this.activeIndex(), event.key === 'ArrowDown' ? 1 : -1, true);
        this.setActive(next);
        return;
      }
      case 'Home':
      case 'End': {
        if (!this.expanded() || options.length === 0) {
          return;
        }
        event.preventDefault();
        this.setActive(event.key === 'Home' ? nextEnabled(options, -1, 1) : nextEnabled(options, options.length, -1));
        return;
      }
      case 'Tab': {
        if (!this.expanded() || event.altKey || event.ctrlKey || event.metaKey) {
          return;
        }
        const target: number = this.groupJump(event.shiftKey ? -1 : 1);
        if (target >= 0) {
          event.preventDefault();
          this.setActive(target);
          return;
        }
        // Past the last group, Tab moves into the empty-state and footer slots. The panel renders
        // outside the page flow, so the browser's own Tab order would skip them. In the sheet the
        // slots follow the field in the page, and its focus trap moves through them on its own.
        const first: HTMLElement | undefined =
          event.shiftKey || this.mode() === 'sheet' ? undefined : this.slotFocusables()[0];
        if (first) {
          event.preventDefault();
          first.focus();
        }
        return;
      }
      case 'Enter': {
        if (!this.expanded()) {
          return;
        }
        const option: ViewOption | undefined = options[this.activeIndex()];
        event.preventDefault();
        if (option && !option.item.disabled) {
          this.choose(option, event.ctrlKey || event.metaKey);
        }
        return;
      }
      case 'Escape': {
        if (this.query() || this.activeScopeId() !== null) {
          event.preventDefault();
          event.stopPropagation();
          this.clear();
        } else if (this.opened()) {
          event.preventDefault();
          event.stopPropagation();
          this.close(true);
        }
        return;
      }
      case 'Backspace': {
        if (!this.query() && this.activeScopeId() !== null) {
          event.preventDefault();
          this.setScope(null);
        }
        return;
      }
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    const next: Node | null = event.relatedTarget as Node | null;
    if (next && this.isInside(next)) {
      return;
    }
    // The sheet covers the screen; only its back button, Esc or a choice close it.
    if (this.mode() === 'sheet') {
      return;
    }
    this.close(false);
  }

  /** Keeps focus in the field when the pointer presses anywhere in the popup but the field itself. */
  protected onSurfaceMousedown(event: MouseEvent): void {
    if (!(event.target instanceof HTMLInputElement)) {
      event.preventDefault();
    }
  }

  protected onOptionClick(event: MouseEvent, option: ViewOption): void {
    if (!option.item.disabled) {
      this.choose(option, event.ctrlKey || event.metaKey);
    }
  }

  protected onOptionHover(option: ViewOption): void {
    if (!option.item.disabled && this.activeIndex() !== option.index) {
      this.activeIndex.set(option.index);
    }
  }

  protected onFieldClick(): void {
    this.open();
    this.inputElement()?.focus();
  }

  protected onTriggerClick(): void {
    this.focus();
  }

  //#endregion

  //#region Private methods
  private open(): void {
    if (!this.disabled()) {
      this.setOpened(true);
    }
  }

  private setOpened(value: boolean): void {
    if (this.opened() !== value) {
      if (value) {
        this.activeIndex.set(nextEnabled(this.options(), -1, 1));
      }
      this.opened.set(value);
      this.openedChange.emit(value);
    }
  }

  private clear(): void {
    const input: HTMLInputElement | null = this.inputElement();
    if (input) {
      input.value = '';
    }
    this.query.set('');
    if (this.activeScopeId() !== null) {
      this.activeScopeId.set(null);
      this.scopeChange.emit(null);
    }
    this.emitQuery();
  }

  private choose(option: ViewOption, newTab: boolean): void {
    this.itemSelect.emit({ item: option.item, groupId: option.groupId, newTab });
    this.close(true);
    this.clear();
  }

  private setActive(index: number): void {
    this.activeIndex.set(index);
    const id: string | undefined = this.options()[index]?.id;
    if (id) {
      afterNextRender(() => document.getElementById(id)?.scrollIntoView?.({ block: 'nearest' }), {
        injector: this.injector,
      });
    }
  }

  /** The first enabled row of the next (or previous) group, or -1 when there is none that way. */
  private groupJump(direction: 1 | -1): number {
    const groups: ViewGroup[] = this.view();
    const active: number = this.activeIndex();
    const current: number = groups.findIndex((group: ViewGroup) =>
      group.options.some((option: ViewOption) => option.index === active),
    );
    for (
      let index: number = current === -1 ? (direction === 1 ? 0 : groups.length - 1) : current + direction;
      index >= 0 && index < groups.length;
      index += direction
    ) {
      const option: ViewOption | undefined = groups[index].options.find(
        (candidate: ViewOption) => !candidate.item.disabled,
      );
      if (option) {
        return option.index;
      }
    }
    return -1;
  }

  private scheduleQuery(): void {
    clearTimeout(this.debounceHandle);
    const length: number = this.query().trim().length;
    if (length > 0 && length < this.minChars()) {
      this.pending.set(false);
      return;
    }
    if (this.debounce() <= 0) {
      this.emitQuery();
      return;
    }
    this.pending.set(true);
    this.debounceHandle = setTimeout(() => this.emitQuery(), this.debounce());
  }

  private emitQuery(): void {
    clearTimeout(this.debounceHandle);
    this.pending.set(false);
    const query: SearchActionQuery = { query: this.query().trim(), scopeId: this.activeScopeId() };
    const key: string = JSON.stringify(query);
    if (key !== this.lastEmitted) {
      this.lastEmitted = key;
      this.queryChange.emit(query);
    }
  }

  /** The focusable elements an app placed in the empty-state and footer slots, in page order. */
  private slotFocusables(): HTMLElement[] {
    const surface: HTMLElement | null =
      typeof document !== 'undefined' ? document.getElementById(this.surfaceId) : null;
    if (!surface) {
      return [];
    }
    const selector: string = SLOT_SELECTORS.flatMap((slot: string) =>
      FOCUSABLE.map((focusable: string) => slot + ' ' + focusable),
    ).join(', ');
    return Array.from(surface.querySelectorAll<HTMLElement>(selector));
  }

  /**
   * When focus is in the component, such as on a slot button that called `setQuery`, keeps the results
   * open and puts focus back in the field, so the arrow keys work at once. Leaves focus elsewhere alone.
   */
  private keepFocusInField(): void {
    const active: Element | null = typeof document !== 'undefined' ? document.activeElement : null;
    if (!active || !this.isInside(active)) {
      return;
    }
    this.open();
    const input: HTMLInputElement | null = this.inputElement();
    if (input && active !== input) {
      input.focus();
    }
  }

  /**
   * Tab past the last slot element: closes the results and moves focus to the first tabbable element
   * after the component, where Tab past the last group goes. With none, the field loses focus.
   */
  private leaveForward(): void {
    const host: HTMLElement = this.host.nativeElement;
    const surface: HTMLElement | null = document.getElementById(this.surfaceId);
    const after: HTMLElement | undefined = Array.from(document.body.querySelectorAll<HTMLElement>('*')).find(
      (element: HTMLElement) =>
        (host.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0 &&
        !host.contains(element) &&
        !surface?.contains(element) &&
        this.interactivity.isFocusable(element) &&
        this.interactivity.isTabbable(element),
    );
    this.close(false);
    if (after) {
      after.focus();
    } else {
      this.inputElement()?.blur();
    }
  }

  private inputElement(): HTMLInputElement | null {
    return typeof document !== 'undefined' ? (document.getElementById(this.inputId) as HTMLInputElement | null) : null;
  }

  /** The node is in this component or in its popup, which the overlay renders outside it. */
  private isInside(node: Node): boolean {
    if (this.host.nativeElement.contains(node)) {
      return true;
    }
    const surface: HTMLElement | null =
      typeof document !== 'undefined' ? document.getElementById(this.surfaceId) : null;
    return !!surface?.contains(node);
  }
  //#endregion
}

/** Splits a label into matched and unmatched pieces, case-insensitively, for every occurrence. */
export function highlightSegments(text: string, query: string): LabelSegment[] {
  const needle: string = query.trim().toLowerCase();
  if (!needle) {
    return [{ text, match: false }];
  }
  const haystack: string = text.toLowerCase();
  const segments: LabelSegment[] = [];
  let from = 0;
  let at: number = haystack.indexOf(needle);
  while (at !== -1) {
    if (at > from) {
      segments.push({ text: text.slice(from, at), match: false });
    }
    segments.push({ text: text.slice(at, at + needle.length), match: true });
    from = at + needle.length;
    at = haystack.indexOf(needle, from);
  }
  if (from < text.length) {
    segments.push({ text: text.slice(from), match: false });
  }
  return segments;
}

/** The next enabled option from `start` in `direction`, wrapping only when asked; -1 when none. */
function nextEnabled(options: ViewOption[], start: number, direction: 1 | -1, wrap = false): number {
  const count: number = options.length;
  if (count === 0) {
    return -1;
  }
  for (let step = 1; step <= count; step++) {
    let index: number = start + direction * step;
    if (wrap) {
      index = ((index % count) + count) % count;
    } else if (index < 0 || index >= count) {
      break;
    }
    if (!options[index].item.disabled) {
      return index;
    }
  }
  return wrap ? start : -1;
}

/** Parses `mod+k` style shortcuts. `mod` is ⌘ on Apple platforms and Ctrl elsewhere. */
function parseShortcut(value: string, isApple: boolean): ParsedShortcut | null {
  const parts: string[] = value
    .toLowerCase()
    .split('+')
    .map((part: string) => part.trim())
    .filter(Boolean);
  const key: string | undefined = parts.pop();
  if (!key) {
    return null;
  }
  const parsed: ParsedShortcut = { key, ctrl: false, meta: false, alt: false, shift: false };
  for (const part of parts) {
    if (part === 'mod') {
      parsed[isApple ? 'meta' : 'ctrl'] = true;
    } else if (part === 'ctrl' || part === 'control') {
      parsed.ctrl = true;
    } else if (part === 'meta' || part === 'cmd') {
      parsed.meta = true;
    } else if (part === 'alt' || part === 'option') {
      parsed.alt = true;
    } else if (part === 'shift') {
      parsed.shift = true;
    }
  }
  return parsed;
}

function matchesShortcut(event: KeyboardEvent, shortcut: ParsedShortcut): boolean {
  return (
    event.key?.toLowerCase() === shortcut.key &&
    event.ctrlKey === shortcut.ctrl &&
    event.metaKey === shortcut.meta &&
    event.altKey === shortcut.alt &&
    event.shiftKey === shortcut.shift
  );
}

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/**
 * Keeps `target` true while the viewport is narrower than `pixels`. These thresholds change what
 * the component is (a field, a popover, a modal sheet), not only how it is laid out, so they are
 * decided here rather than by a container query. Returns the cleanup.
 */
function watchNarrowerThan(pixels: number, target: WritableSignal<boolean>): () => void {
  if (!(pixels > 0) || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    target.set(false);
    return () => undefined;
  }
  const query: MediaQueryList = window.matchMedia(`(max-width: ${pixels - 0.02}px)`);
  const update = (): void => target.set(query.matches);
  update();
  query.addEventListener('change', update);
  return () => query.removeEventListener('change', update);
}
