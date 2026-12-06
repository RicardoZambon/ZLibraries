import { Component, inject, Injectable, OnDestroy, signal, WritableSignal } from '@angular/core';
import { DataGridComponent, DataGridDataset, IGridColumn, IListParameters } from '@zambon-dev/ui/library';
import { Observable, Subscription } from 'rxjs';
import { DemoOrder, DemoOrdersApi, DemoOrdersPage, ORDER_STATUS_INTENTS, ORDER_STATUS_TEXTS } from './demo-orders';

/**
 * An actions column with Edit and Delete in a multi-select grid. Delete does not show on a paid
 * order. The header checkbox selects every loaded row.
 */
@Injectable()
class OrdersDataset extends DataGridDataset {
  /** What the last row action or double click did, shown under the grid. */
  public readonly lastEvent: WritableSignal<string> = signal('Double-click a row, or use its buttons.');

  private readonly api: DemoOrdersApi = new DemoOrdersApi(60);

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '6rem' },
    { field: 'customer.name', headerName: 'Customer', size: 'minmax(10rem, 1fr)' },
    { field: 'product', headerName: 'Product', size: 'minmax(10rem, 1fr)' },
    {
      field: 'status',
      headerName: 'Status',
      type: 'badge',
      enumValues: ORDER_STATUS_TEXTS,
      badgeIntents: ORDER_STATUS_INTENTS,
      size: '7.5rem',
    },
    {
      field: '',
      headerName: '',
      type: 'actions',
      actions: [
        {
          icon: 'fa-solid fa-pen',
          label: 'Edit',
          handler: (order: DemoOrder): void => this.lastEvent.set(`Edit order ${order.id}`),
        },
        {
          icon: 'fa-solid fa-trash',
          label: 'Delete',
          intent: 'danger',
          visible: (order: DemoOrder): boolean => !order.paid,
          handler: (order: DemoOrder): void => {
            this.removeKeys([this.getRowInternalKey(order)]);
            this.lastEvent.set(`Deleted order ${order.id}`);
          },
        },
      ],
    },
  ];

  constructor() {
    super();
    this.configs = { ...this.configs, multiSelect: true, selectOnClick: false };
  }

  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    return this.api.list(parameters);
  }
}

/**
 * Row actions, select all and double click. The line under the grid shows what happened. In a
 * framework list view, a double click opens the record through the Open button instead.
 */
@Component({
  selector: 'example-data-grid-row-actions',
  imports: [DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: OrdersDataset }],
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
  protected readonly dataset: OrdersDataset = inject(DataGridDataset) as OrdersDataset;

  private readonly activated: Subscription = this.dataset.rowActivated.subscribe((order: DemoOrder) =>
    this.dataset.lastEvent.set(`Opened order ${order.id}`),
  );

  public ngOnDestroy(): void {
    this.activated.unsubscribe();
  }
}
