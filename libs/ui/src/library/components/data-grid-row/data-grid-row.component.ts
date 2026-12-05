import { NgClass, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  inject,
  input,
  Input,
  InputSignal,
  OnInit,
  Output,
  signal,
  WritableSignal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { NgxResizeObserverModule } from 'ngx-resize-observer';
import { takeUntil } from 'rxjs';
import {
  formatGridCellValue,
  getGridColumnAlign,
  GridCellDisplay,
  isNumericGridColumn,
} from '../../helpers/grid-cell-format';
import { GridColumnAlign, IGridColumn, IGridRowAction } from '../../models';
import { DataGridDataset } from '../../services/datasets/data-grid.dataset';
import { LocaleService } from '../../services/locale.service';
import { BadgeComponent } from '../badge/badge.component';
import { BaseComponent } from '../base.component';
import { TooltipDirective } from '../tooltip/tooltip.directive';

/** The selection checkbox's accessible name when the configs give none. */
const DEFAULT_SELECT_ROW_TEXT = 'Select row';

/**
 * One row of `lib-data-grid`. Renders a cell per dataset column, using the column's template when
 * it has one, plus a selection checkbox when the grid allows multiple selection.
 */
@Component({
  selector: 'lib-data-grid-row',
  templateUrl: './data-grid-row.component.html',
  host: {
    role: 'row',
    '[attr.aria-rowindex]': 'ariaRowIndex',
    '[attr.aria-selected]': 'dataGridDataset.isKeySelected(rowKey)',
    '[attr.data-row-index]': 'rowIndex()',
    '[attr.tabindex]': 'disabled ? null : tabbable() ? 0 : -1',
    '[class.focused]': 'dataGridDataset.focusedRowKey === rowKey',
    '[class.selected]': 'dataGridDataset.isKeySelected(rowKey)',
    '[class.striped]': 'rowIndex() % 2 === 1',
  },
  styleUrls: ['./data-grid-row.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BadgeComponent,
    FormsModule,
    NgClass,
    NgTemplateOutlet,
    NgxResizeObserverModule,
    TooltipDirective,
    TranslatePipe,
  ],
})
export class DataGridRowComponent extends BaseComponent implements OnInit {
  //#region ViewChilds, Inputs, Outputs
  /** Disables the row, so clicking it neither focuses nor selects it. Defaults to `false`. */
  @Input() public disabled = false;
  /** Marks the first rendered row, which measures the column widths for the header. Defaults to `false`. */
  @Input() public isFirstRow = false;
  /** The record this row shows. Setting it refreshes the row's selected state. */
  @Input() public set rowData(value: any) {
    this._rowData = value;
    this.refreshSelection();
  }

  /**
   * The row's index in the data, which is what the zebra stripe follows. Its position among the
   * rendered rows would not do: the virtual scroll renders a moving window, and a stripe keyed on
   * the DOM swapped on every row whenever that window moved by an odd number of rows.
   */
  public readonly rowIndex: InputSignal<number> = input(0);

  /**
   * Whether this row is the grid's one Tab stop (`tabindex="0"`). The grid sets it on the focused
   * row, or on the first row when none is focused; every other row is `tabindex="-1"`.
   * Defaults to `false`.
   */
  public readonly tabbable: InputSignal<boolean> = input(false);

  /** Emits the width in pixels of the selection checkbox cell whenever it changes. */
  @Output() public selectionResized: EventEmitter<number> = new EventEmitter<number>();
  //#endregion

  //#region Host listeners
  /**
   * Makes this row the dataset's focused row. In a multi-select grid that selects on click, it
   * also syncs the checkbox. Runs on a click on the row; does nothing while disabled.
   *
   * A click on the label around the selection checkbox is skipped: the browser forwards it to the
   * checkbox, and that second click reaches the row too. Handling both toggled the row twice.
   *
   * A click that ends with text selected inside the grid is skipped too: it was a drag to select
   * that text, so the user can copy it without selecting or focusing the row.
   */
  @HostListener('click', ['$event'])
  public setFocus(event?: MouseEvent): void {
    if (event?.target instanceof HTMLLabelElement && event.target.classList.contains('selection-target')) {
      return;
    }

    if (this.hasTextSelectionInGrid()) {
      return;
    }

    if (!this.disabled) {
      this.dataGridDataset.setFocusedRow(this.rowKey);

      if (this.dataGridDataset.configs.multiSelect && (this.dataGridDataset.configs.selectOnClick ?? true)) {
        this.selected.set(this.isRowDataSelected);
      }
    }
  }

  /**
   * Keeps a double or triple click from selecting a word or the cell's text: the double click opens
   * the record, and a selection left behind would make its second click count as a text selection.
   * Dragging still selects text. A control in a cell keeps its own behaviour.
   */
  @HostListener('mousedown', ['$event'])
  public preventMultiClickSelection(event: MouseEvent): void {
    const target: EventTarget | null = event.target;
    if (event.detail > 1 && !(target instanceof HTMLInputElement || target instanceof HTMLButtonElement)) {
      event.preventDefault();
    }
  }

  /**
   * Announces the row as activated through the dataset's `rowActivated`. Runs on a double click on
   * the row; does nothing while disabled.
   */
  @HostListener('dblclick')
  public activate(): void {
    if (!this.disabled) {
      this.dataGridDataset.rowActivated.emit(this.rowData);
    }
  }
  //#endregion

  //#region Variables
  protected dataGridDataset: DataGridDataset = inject(DataGridDataset);

  // A signal rather than a field: the grid announces a selection change from a subscription,
  // and the checkbox below is bound to this. It used to be a plain field refreshed by calling
  // detectChanges() on this component -- which renders, but renders because it was forced
  // rather than because anything was notified. See docs/guides/reactivity.md.
  protected readonly selected: WritableSignal<boolean> = signal(false);

  private _rowData!: any;
  private elementRef: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly localeService: LocaleService = inject(LocaleService);
  //#endregion

  //#region Properties
  /** The record this row shows. */
  public get rowData(): any {
    return this._rowData;
  }

  /** The row's 1-based `aria-rowindex`. The header row is 1, so the first data row is 2. */
  protected get ariaRowIndex(): number {
    return this.rowIndex() + (this.dataGridDataset.configs.hideColumnHeaders ? 1 : 2);
  }

  /** The columns the row shows: the dataset's columns without the hidden ones. */
  protected get columns(): IGridColumn[] {
    return this.dataGridDataset.visibleColumns;
  }

  private get isLaidOut(): boolean {
    return (this.elementRef.nativeElement?.getBoundingClientRect().width ?? 0) > 0;
  }

  private get isRowDataSelected(): boolean {
    return this.dataGridDataset.isKeySelected(this.rowKey);
  }

  protected get rowKey(): string {
    return this.dataGridDataset.getRowInternalKey(this.rowData);
  }

  /** Whether the grid keeps its first data column, and its selection column, in place sideways. */
  protected get pinFirstColumn(): boolean {
    return this.dataGridDataset.configs.pinFirstColumn ?? false;
  }

  protected get selectRowText(): string {
    return this.dataGridDataset.configs.selectRowText ?? DEFAULT_SELECT_ROW_TEXT;
  }
  //#endregion

  //#region Constructor and Angular life cycle methods
  constructor() {
    super();
  }

  public ngOnInit(): void {
    this.selected.set(this.isRowDataSelected);

    this.dataGridDataset.selectedRowsChanged
      .pipe(takeUntil(this.destroy$))
      .subscribe((selectionChanges: { [id: string]: { rowData: any; selected: boolean } }) => {
        if (this.rowKey in selectionChanges) {
          this.selected.set(selectionChanges[this.rowKey].selected);
        }
      });
  }
  //#endregion

  //#region Event handlers
  /**
   * Runs the action's handler with this row's data. The click stops here, so the row is neither
   * focused nor selected.
   */
  protected onActionClicked(event: Event, action: IGridRowAction): void {
    event.stopPropagation();

    if (this.disabled || this.isActionDisabled(action)) {
      return;
    }

    action.handler(this.rowData);
  }

  protected onResize(column: IGridColumn, event: ResizeObserverEntry): void {
    const width: number = event.contentRect.width;

    // A zero means one of two very different things. Before the grid is laid out every column
    // reports zero, and taking that at face value would pin every heading at zero. Once the row
    // itself has a width the layout is live, and a zero is then the real thing: a 1fr column
    // collapsed for want of room, whose heading has to collapse with it or every column to its
    // right sits under the wrong one. Asking the row -- rather than remembering whether this
    // column once measured something -- also covers a column that is born collapsed and never
    // measures anything else.
    if (width <= 0 && !this.isLaidOut) {
      return;
    }

    // Reported on every change, not just the first. The body lays the columns out as a CSS grid of
    // minmax(x, min-content), so a column is only as wide as the content currently rendered --
    // which virtual scrolling keeps changing. Measuring once and latching left the header copying
    // a width the body no longer had, and with many columns that drift accumulated into cells
    // sitting under the wrong heading.
    if (column.realSize !== width) {
      column.realSize = width;
    }
  }

  protected onResizeSelection(event: ResizeObserverEntry): void {
    const width: number = event.contentRect.width;
    this.selectionResized.emit(width);
  }

  protected onToggleSelection(event: MouseEvent): void {
    // A click on the label around the checkbox is followed by the click the browser forwards to the
    // checkbox. Only that second one counts: handling both toggled twice, which left the checkbox
    // ticked and the row not selected.
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }

    if (
      this.disabled ||
      (this.dataGridDataset.configs.multiSelect && (this.dataGridDataset.configs.selectOnClick ?? true))
    ) {
      return;
    }

    this.selected.update((isSelected: boolean) => !isSelected);

    if (this.selected()) {
      this.dataGridDataset.selectRow(this.rowKey);
    } else {
      this.dataGridDataset.deselectRow(this.rowKey);
    }
  }
  //#endregion

  //#region Public methods
  protected alignOf(column: IGridColumn): GridColumnAlign {
    return getGridColumnAlign(column);
  }

  /**
   * The cell of a column without a template, formatted by the column's type. Reads the locale
   * signal, so the row renders again when the application language changes.
   */
  protected formatCell(column: IGridColumn): GridCellDisplay {
    const configs = this.dataGridDataset.configs;
    return formatGridCellValue(this.getValue(column.field), column, this.localeService.locale(), {
      trueText: configs.booleanTrueText ?? 'Yes',
      falseText: configs.booleanFalseText ?? 'No',
    });
  }

  protected isActionDisabled(action: IGridRowAction): boolean {
    return action.disabled?.(this.rowData) ?? false;
  }

  /** The actions of an `actions` column that show in this row. */
  protected visibleActions(column: IGridColumn): IGridRowAction[] {
    return (column.actions ?? []).filter((action: IGridRowAction) => action.visible?.(this.rowData) ?? true);
  }

  protected isNumeric(column: IGridColumn): boolean {
    return isNumericGridColumn(column);
  }

  protected getValue(field: string): any {
    // A null step in a dot path, such as `customer.name` with no customer, shows an empty cell
    // rather than throwing and breaking the row.
    return field.split('.').reduce((value: any, field: string) => value?.[field], this.rowData);
  }
  //#endregion

  //#region Private methods
  /** Whether the document has a non-empty text selection that starts or ends inside this row's grid. */
  private hasTextSelectionInGrid(): boolean {
    const host: HTMLElement = this.elementRef.nativeElement;
    const selection: Selection | null = host.ownerDocument?.getSelection?.() ?? null;
    if (!selection || selection.isCollapsed || selection.toString().trim() === '') {
      return false;
    }

    const grid: Element = host.closest('lib-data-grid') ?? host;
    return grid.contains(selection.anchorNode) || grid.contains(selection.focusNode);
  }

  private refreshSelection(): void {
    this.selected.set(this.isRowDataSelected);
  }
  //#endregion
}
