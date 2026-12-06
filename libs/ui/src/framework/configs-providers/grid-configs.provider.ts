import { Injectable } from '@angular/core';
import { DataGridConfigs, DataGridConfigsProvider } from '@zambon-dev/ui/library';

@Injectable()
export class FrameworkGridConfigsProvider extends DataGridConfigsProvider {
  //#region ViewChilds, Inputs, Outputs
  //#endregion

  //#region Variables
  //#endregion

  //#region Properties
  //#endregion

  //#region Constructor and Angular life cycle methods
  constructor() {
    super();

    Object.assign(this.configs, {
      actionsColumnText: 'Grid-Actions',
      loadingDisplayText: 'Grid-Loading',
      messageOnEmpty: 'Grid-Message-Empty',
      messageOnFailed: 'Grid-Message-Failed',
      messageOnLazyLoad: 'Grid-Message-LazyLoad',
      selectAllText: 'Grid-SelectAll',
      selectRowText: 'Grid-SelectRow',
      totalRowsText: 'Grid-TotalRows',
      totalRowText: 'Grid-TotalRow',
      booleanTrueText: 'Grid-Yes',
      booleanFalseText: 'Grid-No',
      columnChooserText: 'Grid-Columns',
      resetColumnsText: 'Grid-ResetColumns',
      resizeColumnText: 'Grid-ResizeColumn',
      copiedText: 'Grid-Copied',
      copiedRowText: 'Grid-CopiedRow',
      quickSearchText: 'Grid-Search',
    } as DataGridConfigs);
  }
  //#endregion

  //#region Event handlers
  //#endregion

  //#region Public methods
  //#endregion

  //#region Private methods
  //#endregion
}
