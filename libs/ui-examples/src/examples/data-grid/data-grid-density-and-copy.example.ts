import { Component, Injectable } from '@angular/core';
import { DataGridComponent, DataGridDataset, IGridColumn, IListParameters } from '@zambon-dev/ui/library';
import { Observable } from 'rxjs';
import { DemoOrdersApi, DemoOrdersPage } from './demo-orders';

/**
 * Many columns in a compact grid, wider than the screen, with the customer pinned at the start.
 * Multi-select, so Ctrl+C copies the ticked rows.
 */
@Injectable()
class OrdersDataset extends DataGridDataset {
  private readonly api: DemoOrdersApi = new DemoOrdersApi(120);

  public override columns: IGridColumn[] = [
    { field: 'customer.name', headerName: 'Customer', size: '12rem' },
    { field: 'id', headerName: 'Order', type: 'number', size: '6rem' },
    { field: 'customer.city', headerName: 'City', size: '9rem' },
    { field: 'customer.country', headerName: 'Country', size: '8rem' },
    { field: 'customer.email', headerName: 'Email', size: '16rem' },
    { field: 'product', headerName: 'Product', size: '12rem' },
    { field: 'quantity', headerName: 'Quantity', type: 'number', size: '6rem' },
    { field: 'total', headerName: 'Total', type: 'currency', currency: 'BRL', size: '9rem' },
    { field: 'discount', headerName: 'Discount', type: 'percent', size: '6rem' },
    { field: 'orderedOn', headerName: 'Ordered', type: 'date', utc: true, size: '8rem' },
    { field: 'paid', headerName: 'Paid', type: 'boolean', size: '6rem' },
  ];

  constructor() {
    super();
    this.configs = {
      ...this.configs,
      density: 'compact',
      pinFirstColumn: true,
      multiSelect: true,
      gridLabel: 'Orders',
    };
  }

  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    return this.api.list(parameters);
  }
}

/**
 * A compact grid with the first column pinned while the rest scrolls sideways. Tick rows and press
 * Ctrl+C (Cmd+C on a Mac) to copy them as tab-separated text, ready to paste into a spreadsheet.
 */
@Component({
  selector: 'example-data-grid-density-and-copy',
  imports: [DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: OrdersDataset }],
  template: `
    <div class="p-4 max-w-3xl">
      <div class="h-80">
        <lib-data-grid></lib-data-grid>
      </div>
      <p class="mt-2">
        Scroll sideways: the customer stays in place. Tick some rows, focus one and press Ctrl+C (Cmd+C on a Mac), then
        paste into a spreadsheet. With no row ticked, Ctrl+C copies the focused row. You can also drag over a cell's
        text to select and copy just that.
      </p>
    </div>
  `,
})
export class DataGridDensityAndCopyExample {}
