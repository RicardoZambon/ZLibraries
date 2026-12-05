import { Component, inject, Injectable, OnDestroy, signal, WritableSignal } from '@angular/core';
import { DataGridComponent, DataGridDataset, IGridColumn, IListParameters } from '@zambon-dev/ui/library';
import { Observable, of } from 'rxjs';

interface OrderRow {
  id: number;
  customer: string;
  total: number;
}

const ORDER_COUNT = 250;
const CUSTOMERS: string[] = ['Ada', 'Grace', 'Linus', 'Margaret', 'Alan', 'Barbara'];

/**
 * 250 orders, served a block at a time as the grid asks for them, with the total. The grid has a
 * name for screen readers through the `gridLabel` setting.
 */
@Injectable()
class OrdersDataset extends DataGridDataset {
  /** What the last Enter or double click opened, shown under the grid. */
  public readonly lastEvent: WritableSignal<string> = signal('Nothing opened yet.');

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '6rem' },
    { field: 'customer', headerName: 'Customer', size: 'minmax(10rem, 1fr)' },
    { field: 'total', headerName: 'Total', type: 'currency', currency: 'USD', size: '8rem' },
  ];

  constructor() {
    super();
    this.configs = { ...this.configs, gridLabel: 'Orders', showTotalRows: true };
  }

  public getData(parameters: IListParameters): Observable<{ items: OrderRow[]; totalRows: number }> {
    // endRow is the block size: how many rows to return from startRow.
    const start: number = parameters.startRow;
    const end: number = Math.min(start + parameters.endRow, ORDER_COUNT);
    const items: OrderRow[] = [];

    for (let index = start; index < end; index++) {
      items.push({ id: index + 1, customer: CUSTOMERS[index % CUSTOMERS.length], total: 25 + ((index * 37) % 400) });
    }

    return of({ items, totalRows: ORDER_COUNT });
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

  private readonly activated = this.dataset.rowActivated.subscribe((row: OrderRow) =>
    this.dataset.lastEvent.set(`Opened order ${row.id} for ${row.customer}`),
  );

  public ngOnDestroy(): void {
    this.activated.unsubscribe();
  }
}
