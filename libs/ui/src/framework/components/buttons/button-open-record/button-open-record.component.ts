import { Component, forwardRef, inject, input, InputSignal, OnInit, signal, WritableSignal } from '@angular/core';
import { Router } from '@angular/router';
import { DataGridDataset, RibbonButtonComponent, RibbonGroupChild } from '@zambon-dev/ui/library';
import { takeUntil } from 'rxjs';
import { Tab } from '../../../models';
import { TabService } from '../../../services';
import { BaseButton } from '../base-button';

/**
 * Ribbon button that opens the record selected in the surrounding data grid in the current tab.
 * Enabled only when exactly one row is selected. It also opens a row the grid reports through
 * `rowActivated`, a double click or Enter, unless the grid's configs set `openOnDoubleClick` to `false`.
 */
@Component({
  selector: 'framework-button-open-record',
  templateUrl: './button-open-record.component.html',
  imports: [RibbonButtonComponent],
  providers: [{ provide: RibbonGroupChild, useExisting: forwardRef(() => ButtonOpenRecordComponent) }],
})
export class ButtonOpenRecordComponent extends BaseButton implements OnInit {
  //#region ViewChilds, Inputs, Outputs
  /** Segment added between `rootPath` and the record's ID. Unset by default. */
  public readonly elementPath: InputSignal<string | undefined> = input<string>();
  /** Base URL of the record page. Defaults to the current router URL. */
  public readonly rootPath: InputSignal<string | undefined> = input<string>();
  //#endregion

  //#region Variables
  private dataGridDataset: DataGridDataset = inject(DataGridDataset);
  private router: Router = inject(Router);
  // A signal rather than a field: the grid announces a selection change from a subscription, and
  // this is what enables the button.
  private readonly selectionCount: WritableSignal<number> = signal(0);
  private tabService: TabService = inject(TabService);
  //#endregion

  //#region Properties
  protected get isSelectedOneRecord(): boolean {
    return this.selectionCount() === 1;
  }

  /** Whether the button may open a record: enabled, allowed and shown. */
  private get canOpen(): boolean {
    return !this.disabled() && this.isAccessLoaded() && this.isVisible();
  }
  //#endregion

  //#region Constructor and Angular life cycle methods

  public ngOnInit(): void {
    this.dataGridDataset.selectedRowsChanged.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.selectionCount.set(this.dataGridDataset.selectedRowKeys.length);
    });

    // A double click on a row opens it the way this button would, so every list with an Open
    // button gets it. The grid's `openOnDoubleClick` setting turns it off.
    this.dataGridDataset.rowActivated.pipe(takeUntil(this.destroy$)).subscribe((rowData: any) => {
      this.onRowActivated(rowData);
    });
  }
  //#endregion

  //#region Event handlers
  protected onButtonClicked(): void {
    if (!this.canOpen || !this.isSelectedOneRecord) {
      return;
    }

    const selectedKey: string = this.dataGridDataset.selectedRowKeys[0];
    this.openRecord(this.dataGridDataset.getRowID(selectedKey));
  }

  /**
   * Opens the activated row, whatever the selection holds: the double click that activated it has
   * already toggled the selection twice. Does nothing when the grid's configs set
   * `openOnDoubleClick` to `false`, or when the button could not open a record itself.
   */
  protected onRowActivated(rowData: any): void {
    if (this.dataGridDataset.configs?.openOnDoubleClick === false || !this.canOpen || !rowData) {
      return;
    }

    const key: string = this.dataGridDataset.getRowInternalKey(rowData);
    this.openRecord(this.dataGridDataset.getRowID(key));
  }
  //#endregion

  //#region Public methods
  //#endregion

  //#region Private methods
  private openRecord(id: any): void {
    let path: string = this.rootPath() ?? this.router.url;

    const elementPath: string | undefined = this.elementPath();
    if (elementPath) {
      path += `/${elementPath}`;
    }

    path += `/${id}`;

    this.tabService.navigateCurrentTab(new Tab({ entityBaseUrl: path, url: path }));
  }
  //#endregion
}
