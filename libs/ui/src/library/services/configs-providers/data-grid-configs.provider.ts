import { Injectable } from '@angular/core';
import { DataGridConfigs } from '../../models/configs/data-grid-configs';
import { GridConfigsProvider } from './grid-configs.provider';

@Injectable()
export class DataGridConfigsProvider extends GridConfigsProvider<DataGridConfigs> {
  //#region ViewChilds, Inputs, Outputs
  //#endregion

  //#region Variables
  //#endregion

  //#region Properties
  //#endregion

  //#region Constructor and Angular life cycle methods
  constructor() {
    super();

    this._configs = {
      ...this._configs,
      actionsColumnText: 'Actions',
      multiSelect: false,
      multiSelectSize: 'min-content',
      openOnDoubleClick: true,
      selectAllText: 'Select all rows',
      selectRowText: 'Select row',
      showTotalRows: false,
      totalRowsText: '{{ count }} records',
      totalRowText: '{{ count }} record',
      booleanTrueText: 'Yes',
      booleanFalseText: 'No',
      columnChooser: false,
      columnChooserText: 'Choose columns',
      resetColumnsText: 'Reset columns',
      resizableColumns: false,
      resizeColumnText: 'Resize {{ column }}',
      density: 'comfortable',
      pinFirstColumn: false,
      copiedText: 'Copied {{ count }} rows',
      copiedRowText: 'Copied 1 row',
    } as DataGridConfigs;
  }
  //#endregion

  //#region Event handlers
  //#endregion

  //#region Public methods
  //#endregion

  //#region Private methods
  //#endregion
}
