import { Component, DestroyRef, inject, Injectable, signal, WritableSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ButtonComponent,
  DataGridComponent,
  DataGridDataset,
  IGridColumn,
  IListParameters,
} from '@zambon-dev/ui/library';
import { Observable } from 'rxjs';
import {
  DemoOrder,
  DemoOrdersApi,
  DemoOrdersPage,
  ORDER_STATUS_INTENTS,
  ORDER_STATUS_TEXTS,
  OrderStatus,
} from './demo-orders';

/**
 * Changes the rows in place after the API accepts a change, without reloading the grid: `addNewRow`,
 * `updateRow` and `removeKeys`. The grid keeps its scroll position and its selection.
 */
@Injectable()
class OrdersDataset extends DataGridDataset {
  public readonly api: DemoOrdersApi = new DemoOrdersApi(300);

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '6rem' },
    { field: 'customer.name', headerName: 'Customer', size: 'minmax(10rem, 1fr)' },
    { field: 'product', headerName: 'Product', size: 'minmax(10rem, 1fr)' },
    { field: 'total', headerName: 'Total', type: 'currency', currency: 'BRL', size: '8.5rem' },
    {
      field: 'status',
      headerName: 'Status',
      type: 'badge',
      enumValues: ORDER_STATUS_TEXTS,
      badgeIntents: ORDER_STATUS_INTENTS,
      size: '7.5rem',
    },
  ];

  constructor() {
    super();
    this.configs = { ...this.configs, multiSelect: true, showTotalRows: true, gridLabel: 'Orders' };
  }

  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    return this.api.list(parameters);
  }
}

/**
 * Add an order, ship the ticked ones or remove them. Each button changes the fake API first, then
 * the loaded rows, as your code would after a save succeeds. Scroll down afterwards: the next
 * blocks still load.
 */
@Component({
  selector: 'example-data-grid-editing-rows',
  imports: [ButtonComponent, DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: OrdersDataset }],
  template: `
    <div class="p-4 max-w-5xl">
      <div class="h-96">
        <lib-data-grid [showButtons]="true">
          <div buttons class="flex flex-wrap gap-2">
            <lib-button icon="fa-solid fa-plus" intent="primary" (click)="add()">Add order</lib-button>
            <lib-button icon="fa-solid fa-truck" [disabled]="!selectedCount()" (click)="ship()">Ship</lib-button>
            <lib-button icon="fa-solid fa-trash" intent="danger" [disabled]="!selectedCount()" (click)="remove()">
              Remove
            </lib-button>
          </div>
        </lib-data-grid>
      </div>
      <p class="mt-2" aria-live="polite">{{ lastEvent() }}</p>
    </div>
  `,
})
export class DataGridEditingRowsExample {
  protected readonly lastEvent: WritableSignal<string> = signal('Tick some rows, or add an order.');
  protected readonly selectedCount: WritableSignal<number> = signal(0);

  private readonly dataset: OrdersDataset = inject(DataGridDataset) as OrdersDataset;

  constructor() {
    this.dataset.selectedRowsChanged
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(() => this.selectedCount.set(this.dataset.selectedRowKeys.length));
  }

  /**
   * `addNewRow` puts the row after the loaded ones, and counts it as one more row the API holds
   * before the next block. The fake API lists the newest first, so it holds the new order at the
   * top, and the next block still starts at the right row.
   */
  protected add(): void {
    const order: DemoOrder = {
      ...this.dataset.api.orders[0],
      id: this.dataset.api.nextId(),
      orderedOn: new Date().toISOString().slice(0, 19),
      paid: false,
      status: OrderStatus.Open,
    };
    this.dataset.api.orders.unshift(order);
    this.dataset.addNewRow({ ...order });
    this.dataset.totalRows = (this.dataset.totalRows ?? 0) + 1;
    this.lastEvent.set(`Added order ${order.id} after the loaded rows`);
  }

  /** `updateRow` swaps the data of one row, keyed by the grid's row key. */
  protected ship(): void {
    const keys: string[] = [...this.dataset.selectedRowKeys];
    keys.forEach((key: string) => {
      const order: DemoOrder = this.dataset.getRowData(key);
      const shipped: DemoOrder = { ...order, status: OrderStatus.Shipped };
      this.saveOrder(shipped);
      this.dataset.updateRow(key, shipped);
    });
    this.dataset.clearSelection();
    this.lastEvent.set(`Shipped ${keys.length} order(s)`);
  }

  /**
   * `removeKeys` drops rows and their selection. `true` says the API deleted them, so the next block
   * starts that many rows earlier and skips none. The total is yours to update.
   */
  protected remove(): void {
    const keys: string[] = [...this.dataset.selectedRowKeys];
    keys.forEach((key: string) => {
      const id: number = this.dataset.getRowData(key).id;
      this.dataset.api.orders.splice(
        this.dataset.api.orders.findIndex((order: DemoOrder) => order.id === id),
        1,
      );
    });
    this.dataset.removeKeys(keys, true);
    this.dataset.totalRows = (this.dataset.totalRows ?? keys.length) - keys.length;
    this.lastEvent.set(`Removed ${keys.length} order(s)`);
  }

  /** Writes the order back to the fake API, as a PUT would. */
  private saveOrder(order: DemoOrder): void {
    const index: number = this.dataset.api.orders.findIndex((saved: DemoOrder) => saved.id === order.id);
    const { id, customer, product, quantity, total, discount, orderedOn, paid, status } = order;
    this.dataset.api.orders[index] = { id, customer, product, quantity, total, discount, orderedOn, paid, status };
  }
}
