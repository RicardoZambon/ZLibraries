import { HttpResponse } from '@angular/common/http';
import { EventEmitter, Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { DataGridConfigs } from '../../models/configs/data-grid-configs';
import { IListParameters } from '../../models/data-grid-parameters';
import { IGridColumn } from '../../models/grid-column';
import { GridDataset } from './grid.dataset';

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
  //#endregion

  //#region Properties
  public get selectedRowKeys(): string[] {
    this.tracked();
    return this._selectedRowKeys;
  }
  public set selectedRowKeys(value: string[]) {
    this._selectedRowKeys = value;
    this.touched();
  }

  public get columnsSize(): string {
    const sizes: string[] = [];

    if (this.configs.multiSelect) {
      sizes.push(this.configs.multiSelectSize ?? 'min-content');
    }

    // An actions column is as wide as its buttons unless it says otherwise.
    sizes.push(
      ...this.columns.map((col: IGridColumn) => col.size ?? (col.type === 'actions' ? 'min-content' : 'minmax(0,1fr)')),
    );

    return sizes.join(' ');
  }

  public get hasSelectedRows(): boolean {
    return this.selectedRowKeys.length > 0;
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
    return this.selectedRowKeys.indexOf(key) >= 0;
  }

  public override refresh(): void {
    if (this.hasSelectedRows) {
      this.clearSelection();
    }
    super.refresh();
  }

  public override removeKeys(keys: string[]): void {
    if (!this.hasLoadedRows) {
      return;
    }

    if (this.hasSelectedRows) {
      keys
        .filter((key: string) => this.isKeySelected(key))
        .forEach((key: string) => {
          this.removeSelectedRow(key);
        });
    }

    super.removeKeys(keys);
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
      this.removeSelectedRow(this.selectedRowKeys[0]);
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
  protected removeSelectedRow(key: string): void {
    const index: number = this.selectedRowKeys.indexOf(key);
    if (index >= 0) {
      this._selectedRowKeys.splice(index, 1);
      this.touched();
    }
  }
  //#endregion
}
