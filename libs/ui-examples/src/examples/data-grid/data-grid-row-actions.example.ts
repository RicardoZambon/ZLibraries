import { Component, inject, Injectable, OnDestroy, signal, WritableSignal } from '@angular/core';
import { DataGridComponent, DataGridDataset, IGridColumn } from '@zambon-dev/ui/library';
import { Observable, of, Subscription } from 'rxjs';

interface ContractRow {
  id: number;
  name: string;
  status: string;
  locked: boolean;
}

/**
 * An actions column with Edit and Delete in a multi-select grid. Delete does not show on a locked
 * contract. The header checkbox selects every loaded row.
 */
@Injectable()
class ContractsDataset extends DataGridDataset {
  /** What the last row action or double click did, shown under the grid. */
  public readonly lastEvent: WritableSignal<string> = signal('Double-click a row, or use its buttons.');

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'ID', size: '5rem' },
    { field: 'name', headerName: 'Name', size: 'minmax(12rem, 1fr)' },
    { field: 'status', headerName: 'Status', size: '8rem' },
    {
      field: '',
      headerName: '',
      type: 'actions',
      actions: [
        {
          icon: 'fa-solid fa-pen',
          label: 'Edit',
          handler: (row: ContractRow): void => this.lastEvent.set(`Edit ${row.name}`),
        },
        {
          icon: 'fa-solid fa-trash',
          label: 'Delete',
          intent: 'danger',
          visible: (row: ContractRow): boolean => !row.locked,
          handler: (row: ContractRow): void => {
            this.removeKeys([this.getRowInternalKey(row)]);
            this.lastEvent.set(`Deleted ${row.name}`);
          },
        },
      ],
    },
  ];

  constructor() {
    super();
    this.configs = { ...this.configs, multiSelect: true, selectOnClick: false };
  }

  public getData(): Observable<ContractRow[]> {
    return of([
      { id: 1, name: 'Alpha contract', status: 'Active', locked: false },
      { id: 2, name: 'Beta contract', status: 'Signed', locked: true },
      { id: 3, name: 'Gamma contract', status: 'Draft', locked: false },
      { id: 4, name: 'Delta contract', status: 'Active', locked: false },
    ]);
  }
}

/**
 * Row actions, select all and double click. The line under the grid shows what happened. In a
 * framework list view, a double click opens the record through the Open button instead.
 */
@Component({
  selector: 'example-data-grid-row-actions',
  imports: [DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: ContractsDataset }],
  template: `
    <div class="p-4 max-w-5xl">
      <div class="h-80">
        <lib-data-grid></lib-data-grid>
      </div>
      <p class="mt-2" aria-live="polite">{{ dataset.lastEvent() }}</p>
    </div>
  `,
})
export class DataGridRowActionsExample implements OnDestroy {
  protected readonly dataset: ContractsDataset = inject(DataGridDataset) as ContractsDataset;

  private readonly activated: Subscription = this.dataset.rowActivated.subscribe((row: ContractRow) =>
    this.dataset.lastEvent.set(`Opened ${row.name}`),
  );

  public ngOnDestroy(): void {
    this.activated.unsubscribe();
  }
}
