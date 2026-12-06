import { Component, inject, Injectable, OnDestroy, signal, WritableSignal } from '@angular/core';
import { DataGridComponent, DataGridDataset, IGridColumn, IListParameters } from '@zambon-dev/ui/library';
import { Observable, Subscription } from 'rxjs';
import { DemoOrder, DemoOrdersApi, DemoOrdersPage } from './demo-orders';

/**
 * 250 orders, served a block at a time as the grid asks for them, with the total. The grid has a
 * name for screen readers through the `gridLabel` setting.
 */
@Injectable()
class OrdersDataset extends DataGridDataset {
  /** What the last Enter or double click opened, shown under the grid. */
  public readonly lastEvent: WritableSignal<string> = signal('Nothing opened yet.');

  private readonly api: DemoOrdersApi = new DemoOrdersApi(250);

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '6rem' },
    { field: 'customer.name', headerName: 'Customer', size: 'minmax(10rem, 1fr)' },
    { field: 'total', headerName: 'Total', type: 'currency', currency: 'BRL', size: '8.5rem' },
  ];

  constructor() {
    super();
    this.configs = { ...this.configs, gridLabel: 'Orders', showTotalRows: true };
  }

  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    return this.api.list(parameters);
  }
}

/**
 * The grid from the keyboard. Tab moves into the grid on one row, and the next Tab leaves it. The
 * arrows, Home, End, Page Up and Page Down move between rows, and the next block loads on the way
 * down. Enter opens the row, as a double click does.
 */
@Component({
  selector: 'example-data-grid-keyboard',
  imports: [DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: OrdersDataset }],
  template: `
    <div class="p-4 max-w-3xl">
      <p class="mb-2">
        Tab into the grid, then use the arrow keys, Home, End, Page Up and Page Down. Enter opens the focused row. Tab
        again to leave the grid.
      </p>
      <div class="h-80">
        <lib-data-grid></lib-data-grid>
      </div>
      <p class="mt-2" aria-live="polite">{{ dataset.lastEvent() }}</p>
    </div>
  `,
})
export class DataGridKeyboardExample implements OnDestroy {
  protected readonly dataset: OrdersDataset = inject(DataGridDataset) as OrdersDataset;

  private readonly activated: Subscription = this.dataset.rowActivated.subscribe((order: DemoOrder) =>
    this.dataset.lastEvent.set(`Opened order ${order.id} for ${order.customer?.name}`),
  );

  public ngOnDestroy(): void {
    this.activated.unsubscribe();
  }
}
