import { HttpResponse } from '@angular/common/http';
import { EventEmitter, Injectable, signal, WritableSignal } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { DataGridConfigs } from '../../models/configs/data-grid-configs';
import { COMPACT_GRID_ROW_HEIGHT, DEFAULT_GRID_ROW_HEIGHT } from '../../models/configs/grid-configs';
import { IListParameters } from '../../models/data-grid-parameters';
import { IGridColumn, IGridColumnsState } from '../../models/grid-column';
import { GridDataset } from './grid.dataset';

/** The smallest width, in pixels, a user can give a grid column: 3rem at the default font size. */
export const MIN_GRID_COLUMN_WIDTH = 48;

/** Prefixes `columnsStateKey` in `localStorage`. */
const COLUMNS_STATE_PREFIX = 'zambon-dev.grid.';

/** The browser's `localStorage`, or `null` where there is none, such as in a prerender. */
function columnsStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

@Injectable()
export abstract class DataGridDataset extends GridDataset {
  //#region ViewChilds, Inputs, Outputs
  /**
   * Emits the row's data when the user activates a row: a double click, or Enter on the focused
   * row. A disabled grid emits nothing. The framework's Open button opens the record on it, unless the configs set
   * `openOnDoubleClick` to `false`.
   */
  public rowActivated: EventEmitter<any> = new EventEmitter<any>();
  public selectedRowsChanged: EventEmitter<{ [id: string]: { rowData: any; selected: boolean } }> = new EventEmitter<{
    [id: string]: { rowData: any; selected: boolean };
  }>();
  //#endregion

  //#region Variables
  public override configs: DataGridConfigs;

  public columns!: IGridColumn[];

  private _selectedRowKeys: string[] = [];
  /**
   * The fields of the hidden columns, once the user or a stored state changed them. `null` means
   * each column's own `hidden` decides.
   */
  private readonly hiddenFields: WritableSignal<string[] | null> = signal(null);
  /** The width in pixels of each column the user resized, keyed by `field`. */
  private readonly columnWidths: WritableSignal<Record<string, number>> = signal({});
  //#endregion

  //#region Properties
  /**
   * The keys of the selected rows, as a copy. Keep it as long as you need: later selection changes
   * do not reach it, and changing it does not change the selection. Setting it keeps a copy too.
   */
  public get selectedRowKeys(): string[] {
    this.tracked();
    return [...this._selectedRowKeys];
  }
  public set selectedRowKeys(value: string[]) {
    this._selectedRowKeys = [...value];
    this.touched();
  }

  /**
   * The CSS grid template of the rows: the selection column, then each visible column. A column the
   * user resized is a fixed track of its width in pixels; any other uses its `size`.
   */
  public get columnsSize(): string {
    const sizes: string[] = [];

    if (this.configs.multiSelect) {
      sizes.push(this.configs.multiSelectSize ?? 'min-content');
    }

    // An actions column is as wide as its buttons unless it says otherwise.
    sizes.push(
      ...this.visibleColumns.map((col: IGridColumn) => {
        const width: number | undefined = this.getColumnWidth(col.field);
        if (width !== undefined && col.type !== 'actions') {
          return `${width}px`;
        }
        return col.size ?? (col.type === 'actions' ? 'min-content' : 'minmax(0,1fr)');
      }),
    );

    return sizes.join(' ');
  }

  /** The columns the grid shows: `columns` without the hidden ones. */
  public get visibleColumns(): IGridColumn[] {
    return (this.columns ?? []).filter((column: IGridColumn) => !this.isColumnHidden(column));
  }

  /**
   * The height in pixels the grid gives each row. A `compact` grid uses 32px while `rowHeight` is the
   * default 41.6px. Any other `rowHeight`, set on the dataset or by the configs provider, wins in
   * either density.
   */
  public get effectiveRowHeight(): number {
    const rowHeight: number = this.configs.rowHeight ?? DEFAULT_GRID_ROW_HEIGHT;
    if (this.configs.density === 'compact' && rowHeight === DEFAULT_GRID_ROW_HEIGHT) {
      return COMPACT_GRID_ROW_HEIGHT;
    }
    return rowHeight;
  }

  public get hasSelectedRows(): boolean {
    this.tracked();
    return this._selectedRowKeys.length > 0;
  }
  //#endregion

  //#region Constructor and Angular life cycle methods
  constructor() {
    super();

    this.configs = JSON.parse(JSON.stringify(this.configsProvider.configs));
  }
  //#endregion

  //#region Event handlers
  //#endregion

  //#region Public methods
  public clearSelection(): void {
    if (!this.hasLoadedRows || !this.hasSelectedRows) {
      return;
    }

    const selectedKeys: string[] = this.selectedRowKeys;

    this.selectedRowKeys = [];
    this.clearFocusedRow();
    this.selectedRowsChanged.emit(
      selectedKeys.reduce((keys: { [id: string]: { rowData: any; selected: boolean } }, key: string) => {
        keys[key] = {
          rowData: this.getRowData(key),
          selected: false,
        };
        return keys;
      }, {}),
    );
  }

  /**
   * Whether the user may hide the column: its `hideable`, which defaults to `true`, and to `false`
   * for an `actions` column.
   */
  public isColumnHideable(column: IGridColumn): boolean {
    return column.hideable ?? column.type !== 'actions';
  }

  /** Whether the column is hidden, by the user, a stored state or its own `hidden`. */
  public isColumnHidden(column: IGridColumn): boolean {
    if (!this.isColumnHideable(column)) {
      return false;
    }
    const hidden: string[] | null = this.hiddenFields?.() ?? null;
    return hidden === null ? column.hidden === true : hidden.includes(column.field);
  }

  /**
   * Whether the column may be hidden now. It must be hideable and visible, and another column
   * other than an `actions` column must stay visible: the grid never shows no data at all.
   */
  public canHideColumn(column: IGridColumn): boolean {
    return (
      this.isColumnHideable(column) &&
      !this.isColumnHidden(column) &&
      this.visibleColumns.some((other: IGridColumn) => other.field !== column.field && other.type !== 'actions')
    );
  }

  /**
   * Hides or shows the column with this `field`. Does nothing for a column that is not hideable, or
   * when hiding it would leave no column to show. Saves the state when `columnsStateKey` is set.
   */
  public setColumnHidden(field: string, hidden: boolean): void {
    const column: IGridColumn | undefined = (this.columns ?? []).find((col: IGridColumn) => col.field === field);
    if (!column || !this.isColumnHideable(column) || this.isColumnHidden(column) === hidden) {
      return;
    }
    if (hidden && !this.canHideColumn(column)) {
      return;
    }

    const current: string[] = this.hiddenColumnFields();
    this.hiddenFields.set(hidden ? [...current, field] : current.filter((other: string) => other !== field));
    this.saveColumnsState();
  }

  /** The width in pixels the user gave the column with this `field`, or `undefined` when it has its `size`. */
  public getColumnWidth(field: string): number | undefined {
    return this.columnWidths?.()[field];
  }

  /**
   * Gives the column with this `field` a fixed width in pixels, at least `MIN_GRID_COLUMN_WIDTH`.
   * `null` gives it back its `size`. An `actions` column keeps its size. Saves the state when
   * `columnsStateKey` is set, unless `save` is `false`, as it is while a drag is still going on.
   */
  public setColumnWidth(field: string, width: number | null, save = true): void {
    const column: IGridColumn | undefined = (this.columns ?? []).find((col: IGridColumn) => col.field === field);
    if (!column || column.type === 'actions') {
      return;
    }

    const widths: Record<string, number> = { ...this.columnWidths() };
    if (width === null) {
      if (!(field in widths)) {
        return;
      }
      delete widths[field];
    } else {
      const next: number = Math.max(MIN_GRID_COLUMN_WIDTH, Math.round(width));
      if (widths[field] === next) {
        return;
      }
      widths[field] = next;
    }

    this.columnWidths.set(widths);
    if (save) {
      this.saveColumnsState();
    }
  }

  /** Shows the columns as declared and drops every width, and clears the saved state. */
  public resetColumns(): void {
    this.hiddenFields.set(null);
    this.columnWidths.set({});

    const key: string | null = this.columnsStorageKey;
    if (key) {
      try {
        columnsStorage()?.removeItem(key);
      } catch {
        // Storage refused: nothing was saved there either.
      }
    }
  }

  /**
   * Restores the hidden columns and widths saved under `columnsStateKey`. The grid calls it when it
   * starts. A state that does not parse is ignored, and so are fields no column has any more.
   */
  public restoreColumnsState(): void {
    const key: string | null = this.columnsStorageKey;
    if (!key) {
      return;
    }

    let state: Partial<IGridColumnsState> | null;
    try {
      const stored: string | null | undefined = columnsStorage()?.getItem(key);
      state = stored ? JSON.parse(stored) : null;
    } catch {
      state = null;
    }
    if (!state || typeof state !== 'object') {
      return;
    }

    const columns: IGridColumn[] = this.columns ?? [];

    if (Array.isArray(state.hidden)) {
      const hidden: string[] = state.hidden.filter(
        (field: unknown) =>
          typeof field === 'string' &&
          columns.some((column: IGridColumn) => column.field === field && this.isColumnHideable(column)),
      );
      // A state that hides every column would leave an empty grid: keep the declared columns.
      const leavesData: boolean = columns.some(
        (column: IGridColumn) =>
          column.type !== 'actions' && (!this.isColumnHideable(column) || !hidden.includes(column.field)),
      );
      if (leavesData) {
        this.hiddenFields.set(hidden);
      }
    }

    if (state.widths && typeof state.widths === 'object' && !Array.isArray(state.widths)) {
      const widths: Record<string, number> = {};
      for (const [field, width] of Object.entries(state.widths)) {
        const exists: boolean = columns.some(
          (column: IGridColumn) => column.field === field && column.type !== 'actions',
        );
        if (exists && typeof width === 'number' && Number.isFinite(width) && width > 0) {
          widths[field] = Math.max(MIN_GRID_COLUMN_WIDTH, Math.round(width));
        }
      }
      this.columnWidths.set(widths);
    }
  }

  /** Saves the hidden columns and widths under `columnsStateKey`. Does nothing without one. */
  public saveColumnsState(): void {
    const key: string | null = this.columnsStorageKey;
    if (!key) {
      return;
    }

    const state: IGridColumnsState = { hidden: this.hiddenColumnFields(), widths: { ...this.columnWidths() } };
    try {
      columnsStorage()?.setItem(key, JSON.stringify(state));
    } catch {
      // Storage full or refused: the columns still work, they are just not remembered.
    }
  }

  public export(_format: string, _parameters: IListParameters): Observable<HttpResponse<Blob>> {
    return throwError(() => new Error(`Export is not implemented for ${this.constructor.name}.`));
  }

  public deselectRow(key: string): void {
    if (!this.hasLoadedRows || !this.isKeySelected(key)) {
      return;
    }

    this.removeSelectedRow(key);

    this.selectedRowsChanged.emit({
      [key]: {
        rowData: this.getRowData(key),
        selected: false,
      },
    });
  }

  public deselectRowID(id: any): void {
    if (!this.hasLoadedRows) {
      return;
    }

    const index: number = this.loadedKeys!.map((key: string) => this.getRowID(key)).indexOf(id);

    const key: string = this.loadedKeys![index];
    this.deselectRow(key);
  }

  public getSelectedRowsData(): any[] {
    if (!this.hasLoadedRows || !this.hasSelectedRows) {
      return [];
    }

    return this.selectedRowKeys
      .map((key: string) => this.loadedKeys!.indexOf(key))
      .filter((index: number) => index >= 0)
      .map((index: number) => this.loadedRows![index]);
  }

  public isKeySelected(key: any): boolean {
    this.tracked();
    return this._selectedRowKeys.indexOf(key) >= 0;
  }

  public override refresh(): void {
    if (this.hasSelectedRows) {
      this.clearSelection();
    }
    super.refresh();
  }

  public override removeKeys(keys: string[], deletedFromSource = false): void {
    if (!this.hasLoadedRows) {
      return;
    }

    // A copy, so a list the caller still holds is never changed under it.
    const keysToRemove: string[] = [...keys];
    const deselected: string[] = keysToRemove.filter((key: string) => this.isKeySelected(key));

    if (deselected.length > 0) {
      // Built before the rows go, so each change still carries its row's data. The rows hear it and
      // clear their checkboxes.
      const changes: { [id: string]: { rowData: any; selected: boolean } } = {};
      deselected.forEach((key: string) => {
        changes[key] = { rowData: this.getRowData(key), selected: false };
        this.removeSelectedRow(key);
      });
      this.selectedRowsChanged.emit(changes);
    }

    super.removeKeys(keysToRemove, deletedFromSource);
  }

  public selectRow(key: string): void {
    if (!this.hasLoadedRows) {
      return;
    }

    if (!this.configs.multiSelect) {
      if (this.isKeySelected(key)) {
        return;
      }
      // Clear current selected row.
      this.removeSelectedRow(this._selectedRowKeys[0]);
    }

    if (!this.isKeySelected(key)) {
      this._selectedRowKeys.push(key);
      this.touched();
      this.selectedRowsChanged.emit({
        [key]: {
          rowData: this.getRowData(key),
          selected: true,
        },
      });
    }
  }

  public selectRowID(id: any): void {
    if (!this.hasLoadedRows) {
      return;
    }

    if (this.hasRowWithID(id)) {
      const rowIndex: number = this.loadedRows!.findIndex((row: any) => row[this.compareProperty] === id);

      if (rowIndex < 0) {
        return;
      }

      const key: string | undefined = this.loadedKeys![rowIndex];
      if (key) {
        this.selectRow(key);
      }
    }
  }

  public selectRows(keys: string[]): void {
    if (!this.hasLoadedRows || !this.configs.multiSelect) {
      return;
    }

    // Filter only the keys that are not selected yet.
    const keysNotSelected: string[] = keys.filter((key: string) => !this.isKeySelected(key));

    if (keysNotSelected.length > 0) {
      this._selectedRowKeys.push(...keysNotSelected);
      this.touched();
      this.selectedRowsChanged.emit(
        keys.reduce((keys: { [id: string]: { rowData: any; selected: boolean } }, key: string) => {
          keys[key] = {
            rowData: this.getRowData(key),
            selected: true,
          };
          return keys;
        }, {}),
      );
    }
  }

  /**
   * Makes a row the focused one the way the grid's arrow keys do. A single-select grid selects it,
   * as a click does. A multi-select grid only moves the focus and leaves the selection alone, so
   * walking through the rows does not tick each one; Space toggles the focused row instead.
   */
  public moveFocusedRow(key: string): void {
    if (this.configs.multiSelect) {
      super.setFocusedRow(key);
    } else {
      this.setFocusedRow(key);
    }
  }

  public override setFocusedRow(key: any): void {
    super.setFocusedRow(key);

    if (!this.configs.multiSelect) {
      this.selectRow(key);
    } else if (this.configs.selectOnClick ?? true) {
      if (this.isKeySelected(key)) {
        this.deselectRow(key);
      } else {
        this.selectRow(key);
      }
    }
  }
  //#endregion

  //#region Private methods
  /** The `localStorage` key of the columns state, or `null` when the configs set no `columnsStateKey`. */
  private get columnsStorageKey(): string | null {
    const key: string | undefined = this.configs?.columnsStateKey;
    return key ? `${COLUMNS_STATE_PREFIX}${key}` : null;
  }

  /** The fields of the columns hidden now. */
  private hiddenColumnFields(): string[] {
    return (this.columns ?? [])
      .filter((column: IGridColumn) => this.isColumnHidden(column))
      .map((column: IGridColumn) => column.field)
      .filter((field: string, index: number, fields: string[]) => fields.indexOf(field) === index);
  }

  protected removeSelectedRow(key: string): void {
    const index: number = this._selectedRowKeys.indexOf(key);
    if (index >= 0) {
      this._selectedRowKeys.splice(index, 1);
      this.touched();
    }
  }
  //#endregion
}
