import { Component, Injectable, input } from '@angular/core';
import { DataGridComponent, DataGridDataset, IGridColumn, IListParameters } from '@zambon-dev/ui/library';
import { Observable } from 'rxjs';
import { DemoOrdersApi, DemoOrdersPage } from './demo-orders';

/** The dataset owns the columns and loads the rows. A real one calls your API in `getData`. */
@Injectable()
class OrdersDataset extends DataGridDataset {
  /** Stands in for your API service: 500 orders, served a block at a time. */
  private readonly api: DemoOrdersApi = new DemoOrdersApi(500);

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '6rem' },
    { field: 'customer.name', headerName: 'Customer', size: 'minmax(10rem, 1fr)' },
    { field: 'product', headerName: 'Product', size: 'minmax(10rem, 1fr)' },
    { field: 'total', headerName: 'Total', type: 'currency', currency: 'BRL', size: '8.5rem' },
  ];

  /** `parameters` says which block the grid wants: `startRow`, and `endRow` rows from there. */
  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    return this.api.list(parameters);
  }
}

/**
 * A grid fed by its own dataset. It loads the next block as you scroll. The grid needs a height
 * from its parent.
 */
@Component({
  selector: 'example-data-grid-basic',
  imports: [DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: OrdersDataset }],
  template: `
    <div class="p-4 max-w-5xl h-96">
      <lib-data-grid [disabled]="disabled()" [striped]="striped()"></lib-data-grid>
    </div>
  `,
})
export class DataGridBasicExample {
  /** Turns the whole grid read-only. */
  public readonly disabled = input(false);
  /** Shades every other row. */
  public readonly striped = input(true);
}
