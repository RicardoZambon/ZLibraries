import { EventEmitter, inject, Injectable, signal, WritableSignal } from '@angular/core';
import { Observable, Subscription, take } from 'rxjs';
import { GuidHelper } from '../../helpers';
import { GridConfigs } from '../../models/configs/grid-configs';
import { IGridSort } from '../../models/data-grid-parameters';
import { GridConfigsProvider } from '../configs-providers/grid-configs.provider';
import { BaseDataset } from './base.dataset';

const KEY_FIELD = '_key';

@Injectable()
export abstract class GridDataset extends BaseDataset {
  //#region ViewChilds, Inputs, Outputs
  //#endregion

  //#region Variables
  public configs: GridConfigs;
  public filtersChanged: EventEmitter<{ [key: string]: string }> = new EventEmitter<{ [key: string]: string }>();
  private _isLoading = false;
  private _loadedLastRow = false;
  private _totalRows?: number;
  public loadFinished: EventEmitter<boolean> = new EventEmitter<boolean>();
  public loadStarted: EventEmitter<void> = new EventEmitter<void>();

  protected compareProperty = 'id';
  protected configsProvider: GridConfigsProvider;
  protected focusedRow: string | null = null;
  protected recordBlock = 0;

  private _hasBeenLoaded = false;
  private _loadedKeys?: string[];
  private _loadedRows?: any[];
  private queryFilters?: { [key: string]: string };
  private _sort: IGridSort | null = null;
  private _search = '';
  /** Its own signal, so a call that changes nothing notifies only the readers of this count. */
  private readonly searchRequestsState: WritableSignal<number> = signal(0);
  /** The load in flight, so a refresh can drop it and its answer never lands. */
  private loadSubscription?: Subscription;
  /** Whether any load was asked for yet. A lazy grid has none until something loads it. */
  private loadRequested = false;
  //#endregion

  //#region Properties
  public get isLoading(): boolean {
    this.tracked();
    return this._isLoading;
  }
  public set isLoading(value: boolean) {
    this._isLoading = value;
    this.touched();
  }

  public get loadedLastRow(): boolean {
    this.tracked();
    return this._loadedLastRow;
  }
  public set loadedLastRow(value: boolean) {
    this._loadedLastRow = value;
    this.touched();
  }

  public get totalRows(): number | undefined {
    this.tracked();
    return this._totalRows;
  }
  public set totalRows(value: number | undefined) {
    this._totalRows = value;
    this.touched();
  }

  /** The sort the grid asks for, or `null` when it is not sorted. Change it with `setSort`. */
  public get sort(): IGridSort | null {
    this.tracked();
    return this._sort;
  }

  /** The quick search text, trimmed, or `''`. Change it with `setSearch`. */
  public get search(): string {
    this.tracked();
    return this._search;
  }

  /**
   * How many times `setSearch` was called, including calls that left the text as it was. A search
   * box follows it, so clearing an already empty search still clears text the user typed.
   */
  public get searchRequests(): number {
    return this.searchRequestsState();
  }

  public get filters(): { [key: string]: string } | undefined {
    this.tracked();
    return this.queryFilters;
  }

  public get hasBeenLoaded(): boolean {
    this.tracked();
    return this._hasBeenLoaded;
  }

  public get hasLoadedRows(): boolean {
    this.tracked();
    return !!this._loadedRows && this._loadedRows.length > 0;
  }

  public get keyProperty(): string {
    return this.compareProperty;
  }

  public get loadedKeys(): string[] | undefined {
    this.tracked();
    return this._loadedKeys;
  }

  public get loadedRows(): any[] | undefined {
    this.tracked();
    return this._loadedRows;
  }

  public override get parentEntityId(): any {
    return super.parentEntityId;
  }

  public override set parentEntityId(value: any) {
    super.parentEntityId = value;
    if (this.loadedRows) {
      this.refresh();
    }
  }
  //#endregion

  //#region Constructor and Angular life cycle methods
  constructor() {
    super();

    this.configsProvider = inject(GridConfigsProvider);
    this.configs = JSON.parse(JSON.stringify(this.configsProvider.configs));
  }
  //#endregion

  //#region Event handlers
  //#endregion

  //#region Public methods
  /**
   * Adds a row after the loaded ones, without a reload.
   *
   * @param addedToSource Leave it `true` when the API already holds the row among the rows the grid
   *   has loaded, such as a saved order an API lists newest first. The next block then starts one
   *   row later, so the row is not loaded twice. Pass `false` for a row only the grid holds, such as
   *   a new row still to be saved, so no row is skipped.
   */
  public addNewRow(row: any, addedToSource = true): void {
    this.updateLoadedRows([row]);

    if (!addedToSource) {
      this.recordBlock = Math.max(0, this.recordBlock - 1);
    }
  }

  /** The key of the currently focused row, or null. Read by DataGridRowComponent's host binding. */
  public get focusedRowKey(): string | null {
    this.tracked();
    return this.focusedRow;
  }

  public clearFocusedRow(): void {
    this.focusedRow = null;
    this.touched();
  }

  public getRowData(key: string): any | null {
    if (this.hasLoadedRows) {
      const index: number = this._loadedKeys!.indexOf(key);
      return this.loadedRows![index];
    }
    return null;
  }

  public getRowID(key: string): any {
    const row: any = this.getRowData(key);

    return this.compareProperty.split('.').reduce((row: any, property: string) => row[property], row);
  }

  public getRowInternalKey(row: any): string {
    return row[KEY_FIELD];
  }

  public hasRowWithID(id: any): boolean {
    if (!this.hasLoadedRows) {
      return false;
    }

    const loadedIDs: any[] = this.compareProperty
      .split('.')
      .reduce(
        (loadedRows: any[], property: string) => loadedRows.map((row: any) => row[property]),
        this._loadedRows ?? [],
      )
      .map((row: any) => (typeof id === 'string' ? `${row}` : typeof id === 'number' ? parseInt(`${row}`) : row));

    return loadedIDs.indexOf(id) >= 0;
  }

  public isKeyExists(key: string): boolean {
    return this.hasLoadedRows && this._loadedKeys!.some((x: string) => x === key);
  }

  public loadRows(): void {
    if (this.isLoading) {
      return;
    }

    this.isLoading = true;
    this.loadRequested = true;
    this.loadStarted.emit();

    const parameters: any = {
      endRow: this.configsProvider.configs.recordBlockSize,
      filters: this.queryFilters,
      startRow: this.recordBlock,
    };
    // Sent only when set, so an API that knows neither sees the same request as before.
    if (this._sort) {
      parameters.sort = { [this._sort.field]: this._sort.direction };
    }
    if (this._search) {
      parameters.search = this._search;
    }

    this.loadSubscription = this.getData(parameters)
      .pipe(take(1))
      .subscribe({
        next: (response: any[] | { items: any[]; totalRows: number }) => {
          let rows: any[];
          if (Array.isArray(response)) {
            rows = response;
          } else {
            rows = response?.items ?? [];
            this.totalRows = response?.totalRows;
          }

          this.updateLoadedRows(rows ?? []);
          // Only a block from the API can mark the end. Rows added or updated in place say nothing
          // about what the API still has.
          if ((rows ?? []).length < this.configsProvider.configs.recordBlockSize) {
            this.loadedLastRow = true;
          }

          this.isLoading = false;
          this._hasBeenLoaded = true;
          this.touched();
          this.loadFinished.emit(true);
        },
        error: (_: any) => {
          this.isLoading = false;
          this.loadFinished.emit(false);
        },
      });
  }

  public refresh(): void {
    if (this.focusedRow) {
      this.clearFocusedRow();
    }
    // A load still in flight asked for the old rows: drop it, so its answer cannot land after the
    // new one, and so the new load is not skipped as already running.
    if (this._isLoading) {
      this.loadSubscription?.unsubscribe();
      this.isLoading = false;
    }
    this.clearLoadedRows();
    this.loadRows();
  }

  /**
   * Removes loaded rows by their keys, without a reload.
   *
   * @param deletedFromSource Pass `true` when the API has already deleted the rows. Its later rows
   *   then move up, so the next block starts that many rows earlier and none is skipped. Leave it
   *   `false` when the rows only leave the grid, such as a removal still to be saved.
   */
  public removeKeys(keys: string[], deletedFromSource = false): void {
    if (!this.hasLoadedRows) {
      return;
    }

    keys.forEach((key: string) => {
      if (this.focusedRow === key) {
        this.clearFocusedRow();
      }

      const indexToRemove: number = this._loadedKeys!.indexOf(key);

      if (indexToRemove >= 0) {
        // Need to set again the array values to trigger the change detection.
        this._loadedKeys = this._loadedKeys!.filter((_, index) => index !== indexToRemove);
        this.touched();
        this._loadedRows = this._loadedRows!.filter((_, index) => index !== indexToRemove);
        this.touched();

        if (deletedFromSource) {
          this.recordBlock = Math.max(0, this.recordBlock - 1);
        }
      }
    });
  }

  /**
   * Sorts by one field, or clears the sort with `null`, and reloads from the first block. The API
   * receives it as `sort: { [field]: direction }`.
   */
  public setSort(sort: IGridSort | null): void {
    this._sort = sort ? { ...sort } : null;
    this.touched();
    this.refreshIfStarted();
  }

  /**
   * Sets the quick search text and reloads from the first block. The text is trimmed. The API
   * receives it as `search`, and nothing when it is empty. The same text again does nothing.
   */
  public setSearch(text: string | null | undefined): void {
    const search: string = (text ?? '').trim();
    this.searchRequestsState.update((count: number) => count + 1);
    if (search === this._search) {
      return;
    }
    this._search = search;
    this.touched();
    this.refreshIfStarted();
  }

  public setFilters(filters?: { [key: string]: string }): void {
    this.queryFilters = filters;
    this.filtersChanged.emit(filters);
    this.refresh();
  }

  public setFocusedRow(key: string): void {
    this.focusedRow = key;
    this.touched();
  }

  public updateRow(key: string, newRowData: any): void {
    if (!this.hasLoadedRows) {
      return;
    }

    const index: number = this._loadedKeys!.indexOf(key);
    if (index >= 0) {
      // Need to set the KEY_FIELD value into the new data, to make sure this information is not lost.
      newRowData[KEY_FIELD] = key;

      this._loadedRows![index] = newRowData;

      // Need to update loaded rows to force displayed rows to refresh.
      this.updateLoadedRows([]);
    }
  }
  //#endregion

  //#region Private methods
  /**
   * Reloads a grid that has loaded or is loading. A lazy grid still waiting for its first load keeps
   * the change for that load instead, as `parentEntityId` does.
   */
  private refreshIfStarted(): void {
    // Asked for, not succeeded: after a failed load the grid shows its error, and a new sort or
    // search must still be able to bring the rows back.
    if (this.loadRequested) {
      this.refresh();
    }
  }

  protected clearLoadedRows(): void {
    this._hasBeenLoaded = false;
    this.touched();
    this._loadedRows = undefined;
    this.touched();
    this._loadedKeys = undefined;
    this.touched();
    this.recordBlock = 0;
    this.loadedLastRow = false;
    this.totalRows = undefined;
  }

  protected updateLoadedRows(rows: any[]): void {
    // Assign individual key to each row.
    rows.forEach((row: any) => {
      row[KEY_FIELD] = GuidHelper.generateGUID();
    });

    this._loadedRows = [...(this._loadedRows ?? []), ...rows];
    this.touched();
    this._loadedKeys = [...(this._loadedKeys ?? []), ...rows.map((row: any) => row[KEY_FIELD])];
    this.touched();

    this.recordBlock += rows.length;
  }
  //#endregion

  //#region Abstract methods
  abstract getData(params?: any): Observable<any[] | { items: any[]; totalRows: number }>;
  //#endregion
}
