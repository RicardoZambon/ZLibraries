import { A11yModule } from '@angular/cdk/a11y';
import { ListRange } from '@angular/cdk/collections';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { CdkVirtualScrollViewport, ScrollingModule } from '@angular/cdk/scrolling';
import { DOCUMENT, isPlatformBrowser, NgStyle } from '@angular/common';
import {
  afterEveryRender,
  afterNextRender,
  AfterViewInit,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  InputSignal,
  NgZone,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  Signal,
  signal,
  TemplateRef,
  viewChild,
  ViewContainerRef,
  WritableSignal,
} from '@angular/core';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { debounceTime, filter, fromEvent, Subject, takeUntil } from 'rxjs';
import { formatGridCellValue, getGridColumnAlign, GridCellDisplay } from '../../helpers/grid-cell-format';
import { formatLocaleNumber } from '../../helpers/locale-format';
import { GridColumnAlign, GridSortDirection, IGridColumn, IGridSort } from '../../models';
import { DataGridConfigs } from '../../models/configs';
import { DataGridDataset, MIN_GRID_COLUMN_WIDTH } from '../../services';
import { POPOVER_PANE_CLASS, readPopoverOffset, withPopoverOffset } from '../../helpers/popover-overlay';
import { LocaleService } from '../../services/locale.service';
import { BaseComponent } from '../base.component';
import { DataGridRowComponent } from '../data-grid-row/data-grid-row.component';
import { TooltipDirective } from '../tooltip/tooltip.directive';

/** The footer text when the configs give none. */
const DEFAULT_TOTAL_ROWS_TEXT = '{{ count }} records';
const DEFAULT_TOTAL_ROW_TEXT = '{{ count }} record';

/** The select-all checkbox's accessible name when the configs give none. */
const DEFAULT_ACTIONS_COLUMN_TEXT = 'Actions';
const DEFAULT_SELECT_ALL_TEXT = 'Select all rows';

/** The column chooser's texts and the resize handle's name when the configs give none. */
const DEFAULT_COLUMN_CHOOSER_TEXT = 'Choose columns';
const DEFAULT_RESET_COLUMNS_TEXT = 'Reset columns';
const DEFAULT_RESIZE_COLUMN_TEXT = 'Resize {{ column }}';
const DEFAULT_QUICK_SEARCH_TEXT = 'Search';
/** How long typing must pause, in milliseconds, before the quick search reloads the grid. */
const QUICK_SEARCH_DELAY = 300;

/** What the status region says after a copy, when the configs give no text. */
const DEFAULT_COPIED_TEXT = 'Copied {{ count }} rows';
const DEFAULT_COPIED_ROW_TEXT = 'Copied 1 row';

/** How long the status region keeps the copy announcement, in milliseconds. */
const COPIED_ANNOUNCEMENT_TIME = 5000;

/** How far ArrowLeft and ArrowRight on a resize handle change the column's width, in pixels. */
const RESIZE_STEP = 16;

/** The rows' column gap in pixels, which a row's subgrid takes out of each cell between two others. */
const ROW_CELL_GAP = 16;

/**
 * How far a pinned cell reaches back over the row's start padding, or over the gap after the
 * selection column, in pixels. It is padding inside the cell, so a measured pinned cell is this
 * much wider than its content.
 */
const PINNED_CELL_BLEED = 16;

/** Gives each column chooser an id of its own, for the button's aria-controls. */
let nextColumnChooserId = 0;

/**
 * A virtual-scrolling grid driven by the `DataGridDataset` provided around it. The dataset holds
 * the columns, rows, paging and selection; the grid renders them, loads the next page as the user
 * scrolls, and shows loading, empty and error messages.
 */
@Component({
  selector: 'lib-data-grid',
  templateUrl: './data-grid.component.html',
  styleUrls: ['./data-grid.component.scss'],
  host: {
    '[class.no-borders]': 'showButtons() || showQuickSearch',
    '[class.hide-borders]': 'configs.hideBorders === true',
    '[class.has-column-chooser]': 'showColumnChooser && !isHideColumns',
    '[class.compact]': "configs.density === 'compact'",
    '[class.pin-first-column]': 'pinFirstColumn',
    '[class.unstriped]': '!striped()',
  },
  imports: [A11yModule, DataGridRowComponent, NgStyle, ScrollingModule, TooltipDirective, TranslatePipe],
})
export class DataGridComponent extends BaseComponent implements OnInit, AfterViewInit, OnDestroy {
  //#region ViewChilds, Inputs, Outputs
  private readonly bodyElement: Signal<ElementRef<HTMLDivElement> | undefined> =
    viewChild<ElementRef<HTMLDivElement>>('body');
  private readonly viewport: Signal<CdkVirtualScrollViewport | undefined> = viewChild(CdkVirtualScrollViewport);
  private readonly columnChooserButton: Signal<ElementRef<HTMLButtonElement> | undefined> =
    viewChild<ElementRef<HTMLButtonElement>>('columnChooserButton');
  private readonly columnChooserTemplate: Signal<TemplateRef<unknown> | undefined> =
    viewChild<TemplateRef<unknown>>('columnChooserTemplate');

  /** Disables the rows, so they cannot be focused or selected. Defaults to `false`. */
  public readonly disabled: InputSignal<boolean> = input(false);
  /**
   * When `true`, the grid does not load rows on init and shows a prompt until something else
   * loads the dataset, such as a search. Defaults to `false`.
   */
  public readonly lazyLoadRows: InputSignal<boolean> = input(false);
  /**
   * Shows a bar above the header for content projected with the `buttons` attribute, and drops
   * the grid's borders. Defaults to `false`.
   */
  public readonly showButtons: InputSignal<boolean> = input(false);
  /**
   * Shades every other row. Set it to `false` for plain rows, for example where the stripes
   * compete with a selected row or lower the contrast of the text on them. Hover and selection
   * look the same either way. Defaults to `true`.
   */
  public readonly striped: InputSignal<boolean> = input(true);
  //#endregion

  //#region Variables
  protected dataGridDataset: DataGridDataset = inject(DataGridDataset);
  protected readonly hasFailed: WritableSignal<boolean> = signal(false);
  protected readonly headerRightMargin: WritableSignal<number> = signal(0);
  protected readonly headerScrollLeft: WritableSignal<number> = signal(0);
  /**
   * The height in pixels of the body's horizontal scrollbar while the columns are wider than the
   * grid, else 0. The body grows by it, so the scrollbar does not cover the last row.
   */
  protected readonly horizontalScrollbarHeight: WritableSignal<number> = signal(0);
  /** How many rows the last copy put on the clipboard, while the status region announces it. */
  protected readonly copiedCount: WritableSignal<number | null> = signal(null);
  protected readonly loading: WritableSignal<boolean> = signal(false);
  /** Whether the column chooser popover is open. */
  protected readonly columnChooserOpen: WritableSignal<boolean> = signal(false);
  protected readonly columnChooserId: string = `lib-data-grid-columns-${nextColumnChooserId++}`;
  protected readonly minColumnWidth: number = MIN_GRID_COLUMN_WIDTH;

  private bodyResized$: Subject<void> = new Subject<void>();
  private copiedTimer?: ReturnType<typeof setTimeout>;
  private quickSearchTimer?: ReturnType<typeof setTimeout>;
  /**
   * What the search box holds, exactly as typed. It follows the dataset's search when code changes
   * it, such as a "Clear filters" button calling `setSearch('')`. When the change is only the
   * trimmed form of what is in the box, the box keeps its text: writing the trimmed text back would
   * eat a space the user just typed between two words.
   *
   * It follows each `setSearch` call, not only a change of text: clearing a search that is still
   * empty must also clear what the user typed, or the pending search would send it moments later.
   * The source compares only that count. Any other dataset change, such as a sort or a finished
   * load, would otherwise reset the box while the user types.
   */
  protected readonly quickSearchValue: WritableSignal<string> = linkedSignal<{ search: string }, string>({
    source: computed(() => ({ search: this.dataGridDataset.search, requests: this.dataGridDataset.searchRequests }), {
      equal: (a: { requests: number }, b: { requests: number }) => a.requests === b.requests,
    }),
    computation: ({ search }: { search: string }, previous?: { source: { search: string }; value: string }) =>
      previous && previous.value.trim() === search ? previous.value : search,
  });
  /**
   * The key of a row the keyboard moved to that was not rendered yet. It gets the DOM focus after
   * the virtual scroll renders it; see focusPendingRow.
   */
  private pendingFocusKey: string | null = null;
  private bodyResizeObserver?: ResizeObserver;
  private contentResizeObserver?: ResizeObserver;
  private columnChooserRef?: OverlayRef;
  private readonly document: Document = inject(DOCUMENT);
  private readonly injector: Injector = inject(Injector);
  private readonly overlay: Overlay = inject(Overlay);
  private readonly platformId: object = inject(PLATFORM_ID);
  /** Ends the column drag in progress, if any: removes its listeners and saves the width. */
  private stopColumnResize?: () => void;
  private readonly viewContainerRef: ViewContainerRef = inject(ViewContainerRef);
  private gridRoute = '';
  private isGridCurrentUrl = false;
  private lastPosition = 0;
  private readonly localeService: LocaleService = inject(LocaleService);
  private ngZone: NgZone = inject(NgZone);
  private router: Router = inject(Router);
  private readonly translateService: TranslateService = inject(TranslateService);
  private selectionColRealSize?: number;
  //#endregion

  //#region Properties
  protected get bodyMinHeight(): number {
    let rowsToDisplay: number = this.configs.rowsToDisplay ?? 3;

    let rowsCount: number = this.dataGridDataset.loadedRows?.length ?? 0;
    if (rowsCount === 0) {
      rowsCount = 1;
    }

    if (rowsCount < rowsToDisplay) {
      rowsToDisplay = rowsCount;
    }

    return rowsToDisplay * this.rowHeight + this.horizontalScrollbarHeight();
  }

  /** The height in pixels of each row: `rowHeight`, or 32px in a `compact` grid at the default. */
  protected get rowHeight(): number {
    return this.dataGridDataset.effectiveRowHeight;
  }

  /** Whether the first data column, and the selection column, stay in place sideways. */
  protected get pinFirstColumn(): boolean {
    return this.configs.pinFirstColumn ?? false;
  }

  /** The first column the header and the rows show, which `pinFirstColumn` pins. */
  protected get firstColumn(): IGridColumn | undefined {
    return this.columns[0];
  }

  /**
   * Where the pinned data column sticks after a pinned selection column: the selection cell's full
   * width, its reach over the row's padding included. `null` until the selection cell is measured.
   */
  protected get pinOffset(): string | null {
    return this.pinFirstColumn && this.selectionColRealSize
      ? `${this.selectionColRealSize + PINNED_CELL_BLEED}px`
      : null;
  }

  /**
   * The grid's `aria-rowcount`, header row included. The dataset's `totalRows` when the last load
   * returned one; the loaded rows once the last block is in; otherwise -1, which tells assistive
   * technology the total is unknown.
   */
  protected get ariaRowCount(): number {
    const headerRows: number = this.isHideColumns ? 0 : 1;
    const totalRows: number | undefined = this.dataGridDataset.totalRows;

    if (typeof totalRows === 'number') {
      return totalRows + headerRows;
    }
    if (this.dataGridDataset.loadedLastRow) {
      return (this.dataGridDataset.loadedRows?.length ?? 0) + headerRows;
    }
    return -1;
  }

  /** The columns the header shows: the dataset's columns without the hidden ones. */
  protected get columns(): IGridColumn[] {
    return this.dataGridDataset.visibleColumns;
  }

  /** The columns the chooser lists: every column the user may hide, hidden or not. */
  protected get hideableColumns(): IGridColumn[] {
    return this.dataGridDataset.columns.filter((column: IGridColumn) => this.dataGridDataset.isColumnHideable(column));
  }

  protected get showColumnChooser(): boolean {
    return this.configs.columnChooser ?? false;
  }

  protected get columnChooserText(): string {
    return this.configs.columnChooserText ?? DEFAULT_COLUMN_CHOOSER_TEXT;
  }

  protected get resetColumnsText(): string {
    return this.configs.resetColumnsText ?? DEFAULT_RESET_COLUMNS_TEXT;
  }

  /** Whether the grid shows its quick search box, from the `quickSearch` setting. */
  protected get showQuickSearch(): boolean {
    return this.configs.quickSearch ?? false;
  }

  protected get quickSearchText(): string {
    return this.configs.quickSearchText ?? DEFAULT_QUICK_SEARCH_TEXT;
  }

  protected get resizeColumnText(): string {
    return this.configs.resizeColumnText ?? DEFAULT_RESIZE_COLUMN_TEXT;
  }

  /** The grid's accessible name, a translation key or plain text, or none. */
  protected get gridLabel(): string | null {
    return this.configs.gridLabel || null;
  }

  protected get configs(): DataGridConfigs {
    return this.dataGridDataset.configs;
  }

  protected get gridColumns(): string {
    return this.dataGridDataset.columnsSize;
  }

  protected get hasBeenLoaded(): boolean {
    return this.dataGridDataset.hasBeenLoaded;
  }

  protected get hasLoadedRows(): boolean {
    return (this.dataGridDataset.loadedRows?.length ?? 0) > 0;
  }

  protected get hasMessageToDisplayWhenEmpty(): boolean {
    return this.messageToDisplayWhenEmpty.length > 0;
  }

  protected get isHideColumns(): boolean {
    return this.dataGridDataset.configs.hideColumnHeaders ?? false;
  }

  protected get isShowMultiSelect(): boolean {
    return this.dataGridDataset.configs.multiSelect ?? false;
  }

  protected get messageToDisplayWhenEmpty(): string {
    return this.dataGridDataset?.configs?.messageOnEmpty ?? '';
  }

  protected get messageToDisplayWhenLazyLoad(): string {
    return this.dataGridDataset?.configs?.messageOnLazyLoad ?? '';
  }

  protected get messageToDisplayWhenFailed(): string {
    return this.dataGridDataset?.configs?.messageOnFailed ?? '';
  }

  /** Whether every loaded row is selected. False while no row is loaded. */
  protected get allRowsSelected(): boolean {
    const loadedKeys: string[] = this.dataGridDataset.loadedKeys ?? [];
    return loadedKeys.length > 0 && loadedKeys.every((key: string) => this.dataGridDataset.isKeySelected(key));
  }

  /** Whether some, but not all, loaded rows are selected: the select-all checkbox is indeterminate. */
  protected get someRowsSelected(): boolean {
    const loadedKeys: string[] = this.dataGridDataset.loadedKeys ?? [];
    return !this.allRowsSelected && loadedKeys.some((key: string) => this.dataGridDataset.isKeySelected(key));
  }

  /** Names an `actions` column that has no heading of its own, for screen readers only. */
  protected get actionsColumnText(): string {
    return this.configs.actionsColumnText ?? DEFAULT_ACTIONS_COLUMN_TEXT;
  }

  protected get selectAllText(): string {
    return this.configs.selectAllText ?? DEFAULT_SELECT_ALL_TEXT;
  }

  protected get selectionColWidth(): string {
    if (!this.selectionColRealSize) {
      return this.configs.multiSelectSize ?? 'min-content';
    }
    // A pinned selection cell measures its content; the heading's box also holds the bleed.
    return `${this.selectionColRealSize + (this.pinFirstColumn ? PINNED_CELL_BLEED : 0)}px`;
  }

  /**
   * Whether the total-rows footer shows: the configs ask for it and the last load returned
   * `{ items, totalRows }`. The dataset's `totalRows` is tracked, so the footer follows each load.
   */
  protected get shouldShowTotalRows(): boolean {
    const totalRows: number | undefined = this.dataGridDataset.totalRows;
    return (this.configs.showTotalRows ?? false) && typeof totalRows === 'number';
  }

  /** The total number of records, in the application's language. Reads the locale signal. */
  protected get formattedTotalRows(): string {
    return formatLocaleNumber(this.dataGridDataset.totalRows ?? 0, this.localeService.locale(), {
      maxFractionDigits: 0,
    });
  }

  /** The footer text, singular for a total of exactly 1. */
  protected get totalRowsText(): string {
    if (this.dataGridDataset.totalRows === 1) {
      return this.configs.totalRowText ?? DEFAULT_TOTAL_ROW_TEXT;
    }
    return this.configs.totalRowsText ?? DEFAULT_TOTAL_ROWS_TEXT;
  }

  protected get shouldDisplayMessageWhenEmpty(): boolean {
    return this.dataGridDataset?.configs?.showMessageOnEmpty ?? true;
  }

  /**
   * The text of the status region screen readers hear: the same loading, lazy-load, empty or
   * failure message the grid shows inside its body, or nothing. The visible copies are hidden from
   * assistive technology, because a message is not a row and has no place in the grid's role tree.
   */
  protected get statusText(): string {
    const copiedCount: number | null = this.copiedCount();
    if (copiedCount !== null) {
      return copiedCount === 1
        ? (this.configs.copiedRowText ?? DEFAULT_COPIED_ROW_TEXT)
        : (this.configs.copiedText ?? DEFAULT_COPIED_TEXT);
    }
    if (this.loading()) {
      return this.configs.loadingDisplayText ?? '';
    }
    if (!this.hasBeenLoaded && !this.hasFailed() && this.lazyLoadRows()) {
      return this.messageToDisplayWhenLazyLoad;
    }
    if (this.hasFailed()) {
      return this.messageToDisplayWhenFailed;
    }
    if (
      this.hasBeenLoaded &&
      !this.hasLoadedRows &&
      this.hasMessageToDisplayWhenEmpty &&
      this.shouldDisplayMessageWhenEmpty
    ) {
      return this.messageToDisplayWhenEmpty;
    }
    return '';
  }

  /**
   * The key of the grid's one Tab stop: the focused row, while it is loaded and rendered.
   * Otherwise the first rendered row, which is the first row until the user scrolls. Falling back
   * to a rendered row keeps the grid reachable with Tab when the focused row scrolled out of the
   * virtual scroll's window, and after a refresh dropped it.
   */
  protected get tabbableRowKey(): string | undefined {
    const loadedKeys: string[] = this.dataGridDataset.loadedKeys ?? [];
    if (loadedKeys.length === 0) {
      return undefined;
    }

    // An empty range means the viewport has not measured anything yet: every row counts as rendered.
    const range: ListRange | undefined = this.viewport()?.getRenderedRange();
    const renderedRange: ListRange | undefined = range && range.end > range.start ? range : undefined;
    const focusedKey: string | null = this.dataGridDataset.focusedRowKey;
    const focusedIndex: number = focusedKey === null ? -1 : loadedKeys.indexOf(focusedKey);

    if (
      focusedIndex >= 0 &&
      (!renderedRange || (focusedIndex >= renderedRange.start && focusedIndex < renderedRange.end))
    ) {
      return loadedKeys[focusedIndex];
    }

    const firstRendered: number = renderedRange && renderedRange.start < loadedKeys.length ? renderedRange.start : 0;
    return loadedKeys[firstRendered];
  }

  /** How many rows a PageDown or PageUp moves: the rows that fit in the viewport, at least one. */
  private get pageSize(): number {
    const viewportHeight: number = this.viewport()?.measureViewportSize('vertical') ?? 0;
    const rows: number = Math.floor(viewportHeight / this.rowHeight);
    return Math.max(1, rows > 0 ? rows : (this.configs.rowsToDisplay ?? 1));
  }

  /**
   * Whether the grid is in the document, which it is not while the route-reuse strategy holds its
   * view detached -- the list a tab keeps in its history while the user is on a record.
   *
   * Nothing may measure the CDK viewport then. The body leaving the document is itself a resize,
   * to nothing, and measuring makes the viewport work out its rendered range from a scroll offset
   * of 0 and write that out while detached, which leaves its own change-detection flag stuck until
   * the view renders again. Reattached and scrolled back, the viewport then computes the right
   * range but cannot write the content offset out: the rows are rendered, translated to the top,
   * and the viewport shows the place the user had scrolled to -- an empty list. Coming back is a
   * resize as well, from nothing to the panel, so the measurement still happens, on the way in.
   */
  private get isBodyAttached(): boolean {
    return this.bodyElement()?.nativeElement?.isConnected ?? false;
  }
  //#endregion

  //#region Constructor and Angular life cycle methods
  constructor() {
    super();

    // A row the keyboard moved to outside the rendered window gets the focus once the virtual
    // scroll has rendered it. Does nothing while no such row is waiting.
    afterEveryRender(() => this.focusPendingRow());
  }

  public ngOnInit(): void {
    // Only a browser has saved columns. A prerender renders the columns as declared.
    if (isPlatformBrowser(this.platformId)) {
      this.dataGridDataset.restoreColumnsState();
    }

    this.gridRoute = this.router.url;
    this.isGridCurrentUrl = true;

    this.router.events
      .pipe(
        takeUntil(this.destroy$),
        filter((events: any) => events instanceof NavigationStart || events instanceof NavigationEnd),
      )
      .subscribe((event: NavigationStart | NavigationEnd) => {
        if (event instanceof NavigationStart && this.isGridCurrentUrl) {
          this.lastPosition = this.viewport()?.measureScrollOffset() ?? 0;
          this.isGridCurrentUrl = false;
        } else if (event instanceof NavigationEnd && event.url === this.gridRoute) {
          this.viewport()?.scrollTo({ top: this.lastPosition });
          this.viewport()?.checkViewportSize();
          this.isGridCurrentUrl = true;
        }
      });

    this.dataGridDataset.loadStarted.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.loading.set(true);
    });

    this.dataGridDataset.loadFinished.pipe(takeUntil(this.destroy$)).subscribe((isSuccess: boolean) => {
      this.loading.set(false);
      this.hasFailed.set(!isSuccess);

      setTimeout(() => {
        const viewportWidth: number = this.viewport()?.measureViewportSize('horizontal') ?? 0;
        if (viewportWidth > 0) {
          this.headerRightMargin.set(this.bodyElement()!.nativeElement.clientWidth - viewportWidth);
        }
      }, 100);

      // A load can finish after the user has left the list -- a record opened while the next page
      // was still coming in -- and a detached grid must not be measured. See isBodyAttached.
      setTimeout(() => {
        if (this.isBodyAttached) {
          this.viewport()?.checkViewportSize();
        }
      });
    });

    if (!this.lazyLoadRows()) {
      if (!this.dataGridDataset.loadedRows) {
        this.loading.set(true);
      }
      this.dataGridDataset.loadRows();
    } else if (this.dataGridDataset.isLoading) {
      this.loading.set(true);
    }
  }

  public ngAfterViewInit(): void {
    // The rows scroll sideways inside the CDK viewport while the header sits outside it, so the
    // header has to be moved by hand or the headings stay behind as the cells travel. Read outside
    // Angular and written back inside it, because this fires for every frame of a scroll.
    const viewportElement: HTMLElement | undefined = this.viewport()?.elementRef?.nativeElement;

    if (viewportElement) {
      this.ngZone.runOutsideAngular(() => {
        fromEvent(viewportElement, 'scroll')
          .pipe(takeUntil(this.destroy$))
          .subscribe(() => {
            const scrollLeft: number = viewportElement.scrollLeft;
            if (this.headerScrollLeft() === scrollLeft) {
              return;
            }

            this.headerScrollLeft.set(scrollLeft);
          });
      });
    }

    this.viewport()
      ?.renderedRangeStream.pipe(takeUntil(this.destroy$))
      .subscribe((listRange: ListRange) => {
        const loadedRows: number = this.dataGridDataset.loadedRows?.length ?? 0;
        if (listRange.end >= loadedRows) {
          this.loadNextBlock();
        }
      });

    this.bodyResized$.pipe(debounceTime(150), takeUntil(this.destroy$)).subscribe(() => {
      // Leaving the document is a resize too. A detached grid has nothing to measure, and measuring
      // it is what left the list empty when it came back; see isBodyAttached.
      if (!this.isBodyAttached) {
        return;
      }

      const viewportWidth: number = this.viewport()?.measureViewportSize('horizontal') ?? 0;
      if (viewportWidth > 0) {
        this.headerRightMargin.set(this.bodyElement()!.nativeElement.clientWidth - viewportWidth);
      }
      this.viewport()?.checkViewportSize();
      this.syncHeaderScroll();
      this.measureHorizontalScrollbar();
    });

    this.ngZone.runOutsideAngular(() => {
      this.bodyResizeObserver = new ResizeObserver(() => {
        this.bodyResized$.next();
      });
      this.bodyResizeObserver.observe(this.bodyElement()!.nativeElement);

      // The rows growing wider or narrower than the body, such as after a load or a column resize,
      // adds or takes away the horizontal scrollbar without the body resizing. Measured right away:
      // it only writes a signal.
      const contentWrapper: Element | null | undefined = viewportElement?.querySelector(
        '.cdk-virtual-scroll-content-wrapper',
      );
      if (contentWrapper) {
        this.contentResizeObserver = new ResizeObserver(() => this.measureHorizontalScrollbar());
        this.contentResizeObserver.observe(contentWrapper);
      }
    });
  }

  public override ngOnDestroy(): void {
    this.bodyResizeObserver?.disconnect();
    this.contentResizeObserver?.disconnect();
    this.stopColumnResize?.();
    this.columnChooserRef?.dispose();
    this.columnChooserRef = undefined;
    clearTimeout(this.copiedTimer);
    clearTimeout(this.quickSearchTimer);
    super.ngOnDestroy();
  }
  //#endregion

  //#region Event handlers
  /**
   * Selects every loaded row, or clears the selection when all of them are already selected.
   * Goes through the dataset, so `selectedRowsChanged` announces the change as for any other.
   */
  protected onToggleSelectAll(): void {
    if (this.disabled() || !this.hasLoadedRows) {
      return;
    }

    if (this.allRowsSelected) {
      this.dataGridDataset.clearSelection();
    } else {
      this.dataGridDataset.selectRows(this.dataGridDataset.loadedKeys ?? []);
    }
  }

  /**
   * The keyboard on a focused row: arrows, Home, End, PageUp and PageDown move the focus, Space
   * toggles the row in a multi-select grid and Enter activates it. Only a key pressed on a row
   * itself counts, so a control inside a cell keeps its own keys. A disabled grid ignores them all.
   */
  protected onKeydown(event: KeyboardEvent): void {
    if (this.disabled()) {
      return;
    }

    if (this.isCopyShortcut(event)) {
      this.onCopyKeydown(event);
      return;
    }

    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const target: EventTarget | null = event.target;
    if (!(target instanceof HTMLElement) || target.tagName !== 'LIB-DATA-GRID-ROW') {
      return;
    }

    const loadedKeys: string[] = this.dataGridDataset.loadedKeys ?? [];
    const index = Number(target.dataset['rowIndex']);
    if (!Number.isInteger(index) || index < 0 || index >= loadedKeys.length) {
      return;
    }

    const lastIndex: number = loadedKeys.length - 1;
    let targetIndex: number;

    switch (event.key) {
      case 'ArrowDown':
        targetIndex = Math.min(index + 1, lastIndex);
        break;
      case 'ArrowUp':
        targetIndex = Math.max(index - 1, 0);
        break;
      case 'Home':
        targetIndex = 0;
        break;
      case 'End':
        targetIndex = lastIndex;
        break;
      case 'PageDown':
        targetIndex = Math.min(index + this.pageSize, lastIndex);
        break;
      case 'PageUp':
        targetIndex = Math.max(index - this.pageSize, 0);
        break;
      case ' ':
        if (this.isShowMultiSelect) {
          event.preventDefault();
          this.toggleRowSelection(loadedKeys[index]);
        }
        return;
      case 'Enter':
        event.preventDefault();
        this.dataGridDataset.rowActivated.emit(this.dataGridDataset.getRowData(loadedKeys[index]));
        return;
      default:
        return;
    }

    event.preventDefault();
    this.moveFocusTo(targetIndex, loadedKeys);
  }

  /**
   * Ctrl+C or Cmd+C on a focused row copies rows as tab-separated text, one line per row: the
   * selected rows of a multi-select grid that has a selection, else the focused row. Text the user
   * selected is left to the browser's own copy. Without the Clipboard API nothing happens.
   */
  protected onCopyKeydown(event: KeyboardEvent): void {
    const target: EventTarget | null = event.target;
    if (!(target instanceof HTMLElement) || target.tagName !== 'LIB-DATA-GRID-ROW' || this.hasTextSelection()) {
      return;
    }

    const loadedKeys: string[] = this.dataGridDataset.loadedKeys ?? [];
    const index = Number(target.dataset['rowIndex']);
    if (!Number.isInteger(index) || index < 0 || index >= loadedKeys.length) {
      return;
    }

    const clipboard: Clipboard | undefined = this.document.defaultView?.navigator?.clipboard;
    if (typeof clipboard?.writeText !== 'function') {
      return;
    }

    const selectedKeys: string[] = this.isShowMultiSelect
      ? loadedKeys.filter((key: string) => this.dataGridDataset.isKeySelected(key))
      : [];
    const keys: string[] = selectedKeys.length > 0 ? selectedKeys : [loadedKeys[index]];

    event.preventDefault();
    clipboard.writeText(this.rowsAsText(keys)).then(
      () => this.announceCopied(keys.length),
      () => undefined,
    );
  }

  /** The column chooser button: opens the chooser, or closes it when it is open. */
  protected onToggleColumnChooser(): void {
    if (this.columnChooserOpen()) {
      this.closeColumnChooser(true);
    } else {
      this.openColumnChooser();
    }
  }

  /** A key inside the chooser. Escape closes it and gives the focus back to the button. */
  protected onColumnChooserKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      // Closing the chooser must not also close a dialog the grid sits in.
      event.preventDefault();
      event.stopPropagation();
      this.closeColumnChooser(true);
    }
  }

  /** A chooser checkbox: a ticked box shows its column, a cleared one hides it. */
  protected onToggleColumn(column: IGridColumn, event: Event): void {
    const checkbox: HTMLInputElement = event.target as HTMLInputElement;
    this.dataGridDataset.setColumnHidden(column.field, !checkbox.checked);
    // A refused change, such as hiding the last column, puts the box back.
    checkbox.checked = !this.dataGridDataset.isColumnHidden(column);
  }

  /** The chooser's reset button: every column as declared, every width dropped, nothing saved. */
  protected onResetColumns(): void {
    this.dataGridDataset.resetColumns();
  }

  /**
   * A pointer pressed on a resize handle starts a drag. The moves are heard outside Angular, since
   * they fire for every frame, and write the width to the dataset's signal. Releasing the pointer
   * saves the width.
   */
  protected onResizeStart(event: PointerEvent, column: IGridColumn): void {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.stopColumnResize?.();

    const handle: HTMLElement = event.currentTarget as HTMLElement;
    const rtl: boolean = this.document.defaultView?.getComputedStyle(handle).direction === 'rtl';
    const startX: number = event.clientX;
    const startWidth: number = this.currentColumnWidth(column, handle.parentElement);
    const field: string = column.field;

    const onMove = (moveEvent: PointerEvent): void => {
      const delta: number = (moveEvent.clientX - startX) * (rtl ? -1 : 1);
      this.dataGridDataset.setColumnWidth(field, startWidth + delta, false);
    };
    const onEnd = (): void => {
      this.document.removeEventListener('pointermove', onMove);
      this.document.removeEventListener('pointerup', onEnd);
      this.document.removeEventListener('pointercancel', onEnd);
      this.stopColumnResize = undefined;
      this.dataGridDataset.saveColumnsState();
    };

    this.ngZone.runOutsideAngular(() => {
      this.document.addEventListener('pointermove', onMove);
      this.document.addEventListener('pointerup', onEnd);
      this.document.addEventListener('pointercancel', onEnd);
    });
    this.stopColumnResize = onEnd;
  }

  /** ArrowRight widens the column by 16 pixels and ArrowLeft narrows it, down to the minimum. */
  protected onResizeKeydown(event: KeyboardEvent, column: IGridColumn): void {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') {
      return;
    }
    event.preventDefault();
    event.stopPropagation();

    const handle: HTMLElement = event.currentTarget as HTMLElement;
    const step: number = event.key === 'ArrowRight' ? RESIZE_STEP : -RESIZE_STEP;
    this.dataGridDataset.setColumnWidth(column.field, this.currentColumnWidth(column, handle.parentElement) + step);
  }

  /** A double click on a resize handle gives the column back its declared size. */
  protected onResizeReset(event: MouseEvent, column: IGridColumn): void {
    event.stopPropagation();
    this.dataGridDataset.setColumnWidth(column.field, null);
  }

  protected onSelectionResized(newSize: number): void {
    if (this.selectionColRealSize != newSize) {
      this.selectionColRealSize = newSize;
    }
  }
  //#endregion

  //#region Public methods
  protected alignOf(column: IGridColumn): GridColumnAlign {
    return getGridColumnAlign(column);
  }

  /**
   * Whether the column's heading sorts: the grid's `sortable` setting is on, the column does not opt
   * out, and it has a field to sort by. An `actions` column never sorts.
   */
  protected isSortable(column: IGridColumn): boolean {
    return (
      (this.configs.sortable ?? false) &&
      column.type !== 'actions' &&
      (column.sortable ?? true) &&
      !!this.sortFieldOf(column)
    );
  }

  /** The direction the grid is sorted by this column, or `null` when it is not. */
  protected sortDirectionOf(column: IGridColumn): GridSortDirection | null {
    const sort: IGridSort | null = this.dataGridDataset.sort;
    return sort && sort.field === this.sortFieldOf(column) ? sort.direction : null;
  }

  /** The column header's `aria-sort`, or nothing for a column that does not sort. */
  protected ariaSortOf(column: IGridColumn): 'ascending' | 'descending' | 'none' | null {
    if (!this.isSortable(column)) {
      return null;
    }
    const direction: GridSortDirection | null = this.sortDirectionOf(column);
    return direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none';
  }

  /** A click on a sortable heading: ascending, then descending, then no sort. */
  protected onSortClick(column: IGridColumn): void {
    if (this.disabled() || !this.isSortable(column)) {
      return;
    }
    const direction: GridSortDirection | null = this.sortDirectionOf(column);
    const field: string = this.sortFieldOf(column);
    this.dataGridDataset.setSort(
      direction === null ? { field, direction: 'asc' } : direction === 'asc' ? { field, direction: 'desc' } : null,
    );
  }

  /** Each keystroke in the quick search box. The grid reloads once typing pauses. */
  protected onQuickSearchInput(text: string): void {
    this.quickSearchValue.set(text);
    clearTimeout(this.quickSearchTimer);
    this.quickSearchTimer = setTimeout(() => this.runQuickSearch(), QUICK_SEARCH_DELAY);
  }

  /** Enter in the quick search box searches at once, without waiting for the pause. */
  protected onQuickSearchEnter(event: Event): void {
    // Enter that ends a word being composed, as in Japanese or Chinese input, is not a search.
    // Safari can report that Enter with isComposing false, but with the IME key code, 229.
    const keyboardEvent: KeyboardEvent = event as KeyboardEvent;
    if (keyboardEvent.isComposing || keyboardEvent.keyCode === 229) {
      return;
    }
    event.preventDefault();
    clearTimeout(this.quickSearchTimer);
    this.runQuickSearch();
  }

  private runQuickSearch(): void {
    // A grid disabled while the text waited does not search.
    if (!this.disabled()) {
      this.dataGridDataset.setSearch(this.quickSearchValue());
    }
  }

  /**
   * The name the API sorts by: `sortField`, or `field` with its dot path flattened, so
   * `customer.name` sorts by `customerName`, the name a flattened list model gives it.
   */
  private sortFieldOf(column: IGridColumn): string {
    return column.sortField || column.field.replace(/\.(\w)/g, (_: string, letter: string) => letter.toUpperCase());
  }

  /**
   * Puts the count into the footer text. The translate pipe fills `{{ count }}` for a known
   * key, but returns plain text such as the library default untouched, placeholder and all.
   */
  protected fillCount(text: string): string {
    return text.replace(/\{\{\s*count\s*\}\}/g, this.formattedTotalRows);
  }

  /** The number of rows the last copy took, in the application's language, for the status region. */
  protected get formattedCopiedCount(): string {
    return formatLocaleNumber(this.copiedCount() ?? 0, this.localeService.locale(), { maxFractionDigits: 0 });
  }

  /** Puts the copied rows' count into the status text, when it is plain text the pipe left alone. */
  protected fillCopiedCount(text: string): string {
    return this.copiedCount() === null ? text : text.replace(/\{\{\s*count\s*\}\}/g, this.formattedCopiedCount);
  }

  /** The translateX a pinned heading takes to stay in place while the header row moves sideways. */
  protected pinnedHeaderTransform(): string | null {
    const scrollLeft: number = this.headerScrollLeft();
    return this.pinFirstColumn && scrollLeft ? `translateX(${scrollLeft}px)` : null;
  }

  /**
   * The width of a header cell, in pixels: the width of the column's cell measured in the first
   * row, or before that the width the user gave the column. `null` until either is known.
   *
   * A resized column's cell is narrower than its track: the rows are subgrids with a gap of their
   * own, and a subgrid takes its gap out of its cells. So the header copies the measured cell, as
   * it does for every column, rather than the track's width.
   */
  protected headerWidth(column: IGridColumn): number | null {
    if (column.realSize !== undefined) {
      return column.realSize;
    }
    return column.type === 'actions' ? null : (this.dataGridDataset.getColumnWidth(column.field) ?? null);
  }

  /** Whether the column's header cell has a resize handle. */
  protected isResizable(column: IGridColumn): boolean {
    return (this.configs.resizableColumns ?? false) && column.type !== 'actions';
  }

  /** The resize handle's `aria-valuenow`: the column's track width in whole pixels. */
  protected resizeValue(column: IGridColumn): number {
    return Math.round(this.currentColumnWidth(column, null));
  }

  /**
   * Puts the column's name into the resize handle's name. The translate pipe fills `{{ column }}`
   * for a known key, but returns plain text such as the library default untouched.
   */
  protected fillColumn(text: string, columnName: string): string {
    return text.replace(/\{\{\s*column\s*\}\}/g, columnName);
  }

  protected isFirstVisibleRow(rowIndex: number): boolean {
    const renderedRange: ListRange | undefined = this.viewport()?.getRenderedRange();
    if (renderedRange) {
      return rowIndex === renderedRange.start;
    }
    return false;
  }
  //#endregion

  //#region Private methods
  /**
   * Says through the status region how many rows were copied, for a while. The same text twice in
   * a row would not be announced again, so the region is emptied first and filled a moment later.
   */
  private announceCopied(count: number): void {
    clearTimeout(this.copiedTimer);
    if (this.copiedCount() !== null) {
      this.copiedCount.set(null);
      this.copiedTimer = setTimeout(() => this.announceCopied(count), 100);
      return;
    }
    this.copiedCount.set(count);
    this.copiedTimer = setTimeout(() => this.copiedCount.set(null), COPIED_ANNOUNCEMENT_TIME);
  }

  /** The text a copy takes from a cell: what the cell shows, translated, on one line. */
  private cellText(rowData: unknown, column: IGridColumn): string {
    const value: unknown = column.field
      .split('.')
      .reduce(
        (current: unknown, field: string) => (current as Record<string, unknown> | null | undefined)?.[field],
        rowData,
      );
    const cell: GridCellDisplay = formatGridCellValue(value, column, this.localeService.locale(), {
      trueText: this.configs.booleanTrueText ?? 'Yes',
      falseText: this.configs.booleanFalseText ?? 'No',
    });
    const text: string = cell.translate ? String(this.translateService.instant(cell.text)) : cell.text;
    return text.replace(/[\t\r\n]+/g, ' ');
  }

  /** Whether the document has a non-empty text selection, which the browser's own copy takes. */
  private hasTextSelection(): boolean {
    const selection: Selection | null = this.document.getSelection?.() ?? null;
    return !!selection && !selection.isCollapsed && selection.toString().trim() !== '';
  }

  /** Whether the key is Ctrl+C, or Cmd+C on a Mac. */
  private isCopyShortcut(event: KeyboardEvent): boolean {
    return (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key?.toLowerCase() === 'c';
  }

  /**
   * Measures the body's horizontal scrollbar: the viewport's height less its client height, while
   * its content is wider than it. Writes the signal only on a change. Skipped while detached; see
   * isBodyAttached.
   */
  private measureHorizontalScrollbar(): void {
    const viewportElement: HTMLElement | undefined = this.viewport()?.elementRef?.nativeElement;
    if (!viewportElement || !this.isBodyAttached) {
      return;
    }

    const overflows: boolean = viewportElement.scrollWidth > viewportElement.clientWidth;
    const height: number = overflows ? Math.max(0, viewportElement.offsetHeight - viewportElement.clientHeight) : 0;
    if (this.horizontalScrollbarHeight() !== height) {
      this.horizontalScrollbarHeight.set(height);
    }
  }

  /** The rows as tab-separated text, one line per row, of the visible columns but `actions` ones. */
  private rowsAsText(keys: string[]): string {
    const columns: IGridColumn[] = this.columns.filter((column: IGridColumn) => column.type !== 'actions');
    return keys
      .map((key: string) => {
        const rowData: unknown = this.dataGridDataset.getRowData(key);
        return columns.map((column: IGridColumn) => this.cellText(rowData, column)).join('\t');
      })
      .join('\n');
  }

  /**
   * Opens the column chooser in a CDK overlay under its button. The focus moves to its first
   * control and stays inside until Escape or a click outside closes it.
   */
  private openColumnChooser(): void {
    const button: HTMLButtonElement | undefined = this.columnChooserButton()?.nativeElement;
    const template: TemplateRef<unknown> | undefined = this.columnChooserTemplate();
    if (this.columnChooserOpen() || !button || !template) {
      return;
    }

    this.columnChooserRef = this.overlay.create({
      panelClass: POPOVER_PANE_CLASS,
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop',
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      positionStrategy: this.overlay
        .position()
        .flexibleConnectedTo(button)
        .withPush(true)
        .withViewportMargin(8)
        .withPositions(
          withPopoverOffset(
            [
              { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top' },
              { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom' },
            ],
            readPopoverOffset(button),
          ),
        ),
    });
    this.columnChooserRef.backdropClick().subscribe(() => this.closeColumnChooser(true));
    this.columnChooserRef.attach(new TemplatePortal(template, this.viewContainerRef));
    this.columnChooserOpen.set(true);

    const overlayElement: HTMLElement = this.columnChooserRef.overlayElement;
    afterNextRender(
      () => overlayElement.querySelector<HTMLElement>('input:not([disabled]), button:not([disabled])')?.focus(),
      { injector: this.injector },
    );
  }

  /** Closes the column chooser. With `returnFocus`, the focus goes back to its button. */
  private closeColumnChooser(returnFocus: boolean): void {
    if (!this.columnChooserOpen()) {
      return;
    }
    this.columnChooserRef?.dispose();
    this.columnChooserRef = undefined;
    this.columnChooserOpen.set(false);
    if (returnFocus) {
      this.columnChooserButton()?.nativeElement.focus();
    }
  }

  /**
   * The track width a resize starts from: the user's width when there is one. Otherwise the cell's
   * measured width, or the header cell's, plus the gap the row's subgrid takes out of a cell. That
   * is exact for a column between two others and 8px short for the first or last one. Never below
   * the minimum.
   */
  private currentColumnWidth(column: IGridColumn, headerCell: HTMLElement | null): number {
    const width: number | undefined = this.dataGridDataset.getColumnWidth(column.field);
    if (width !== undefined) {
      return width;
    }
    let cellWidth: number = column.realSize ?? headerCell?.getBoundingClientRect().width ?? 0;
    // A pinned cell holds its reach over the padding or gap before it; the track does not.
    if (this.pinFirstColumn && column === this.firstColumn) {
      cellWidth -= PINNED_CELL_BLEED;
    }
    return Math.max(MIN_GRID_COLUMN_WIDTH, cellWidth + ROW_CELL_GAP);
  }

  /**
   * Gives the DOM focus to the row the keyboard moved to, once it is rendered. Returns whether it
   * did. Drops the request when the row is no longer loaded, such as after a refresh.
   */
  private focusPendingRow(): boolean {
    if (this.pendingFocusKey === null) {
      return false;
    }

    const index: number = this.dataGridDataset.loadedKeys?.indexOf(this.pendingFocusKey) ?? -1;
    if (index < 0) {
      this.pendingFocusKey = null;
      return false;
    }

    const rowElement: HTMLElement | null | undefined = this.bodyElement()?.nativeElement.querySelector<HTMLElement>(
      `lib-data-grid-row[data-row-index="${index}"]`,
    );
    if (!rowElement) {
      return false;
    }

    this.pendingFocusKey = null;
    // Focusing scrolls a row of the rendered buffer into view, and that scroll is what moves the
    // virtual scroll's window along.
    rowElement.focus();
    return true;
  }

  /** Loads the next block when the grid is not loading one and has not reached the end. */
  private loadNextBlock(): void {
    if (this.hasLoadedRows && !this.loading() && !this.dataGridDataset.loadedLastRow) {
      this.loading.set(true);
      this.dataGridDataset.loadRows();
    }
  }

  /**
   * Moves the focus to the row at `index`: the dataset's focused row first, then the DOM focus.
   * A row outside the virtual scroll's rendered window is not in the page yet, so the viewport
   * scrolls to it and the focus follows after it renders. Landing within a page of the last loaded
   * row loads the next block, as scrolling there does.
   */
  private moveFocusTo(index: number, loadedKeys: string[]): void {
    const key: string = loadedKeys[index];

    if (this.dataGridDataset.focusedRowKey !== key) {
      this.dataGridDataset.moveFocusedRow(key);
    }

    if (index >= loadedKeys.length - this.pageSize) {
      this.loadNextBlock();
    }

    this.pendingFocusKey = key;
    if (!this.focusPendingRow()) {
      this.viewport()?.scrollToIndex(index);
    }
  }

  /** Space in a multi-select grid: ticks or clears the row, as its checkbox does. */
  private toggleRowSelection(key: string): void {
    if (this.dataGridDataset.isKeySelected(key)) {
      this.dataGridDataset.deselectRow(key);
    } else {
      this.dataGridDataset.selectRow(key);
    }
  }

  private syncHeaderScroll(): void {
    // Re-inserting the viewport into the DOM -- which is what re-activating a detached tab does --
    // puts its scroll position back to zero without firing a scroll event, so nothing tells the
    // header to come back with it and the headings sit at an offset the body no longer has.
    const scrollLeft: number = this.viewport()?.elementRef?.nativeElement?.scrollLeft ?? 0;

    if (this.headerScrollLeft() !== scrollLeft) {
      this.headerScrollLeft.set(scrollLeft);
    }
  }

  protected trackByFn(index: number, item: any): number {
    return item.key;
  }
  //#endregion
}
