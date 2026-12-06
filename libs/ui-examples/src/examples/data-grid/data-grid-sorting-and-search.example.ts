import { Component, inject, Injectable, signal, WritableSignal } from '@angular/core';
import { DataGridComponent, DataGridDataset, IGridColumn, IListParameters } from '@zambon-dev/ui/library';
import { Observable } from 'rxjs';
import { DemoOrdersApi, DemoOrdersPage, ORDER_STATUS_INTENTS, ORDER_STATUS_TEXTS } from './demo-orders';

/**
 * Sorting and the quick search are two settings. The grid sends both to `getData`, and the API does
 * the work, as ZWebAPI's lists do.
 */
@Injectable()
class OrdersDataset extends DataGridDataset {
  /** What the last request asked the API for, shown under the grid. */
  public readonly lastRequest: WritableSignal<string> = signal('');

  private readonly api: DemoOrdersApi = new DemoOrdersApi(500, 250);

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '6rem' },
    { field: 'customer.name', headerName: 'Customer', size: 'minmax(10rem, 1fr)' },
    { field: 'customer.city', headerName: 'City', size: '9rem' },
    { field: 'product', headerName: 'Product', size: 'minmax(10rem, 1fr)' },
    { field: 'total', headerName: 'Total', type: 'currency', currency: 'BRL', size: '8.5rem' },
    {
      field: 'status',
      headerName: 'Status',
      type: 'badge',
      enumValues: ORDER_STATUS_TEXTS,
      badgeIntents: ORDER_STATUS_INTENTS,
      size: '7.5rem',
      // The status would sort by its number, not by the text it shows, so this column opts out.
      sortable: false,
    },
  ];

  constructor() {
    super();
    this.configs = {
      ...this.configs,
      gridLabel: 'Orders',
      showTotalRows: true,
      sortable: true,
      quickSearch: true,
      quickSearchText: 'Search orders',
    };
  }

  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    this.lastRequest.set(JSON.stringify({ sort: parameters.sort, search: parameters.search }));
    return this.api.list(parameters);
  }
}

/**
 * Click a heading to sort by it: ascending, then descending, then not at all. Type in the search
 * box: once typing pauses, the grid reloads with the text. Try "sao paulo", or "joao chair".
 * The line under the grid shows what the last request sent.
 */
@Component({
  selector: 'example-data-grid-sorting-and-search',
  imports: [DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: OrdersDataset }],
  template: `
    <div class="p-4 max-w-5xl">
      <div class="h-96">
        <lib-data-grid></lib-data-grid>
      </div>
      <p class="mt-2 text-sm">
        Sent to the API: <code>{{ dataset.lastRequest() }}</code>
      </p>
    </div>
  `,
})
export class DataGridSortingAndSearchExample {
  protected readonly dataset: OrdersDataset = inject(DataGridDataset) as OrdersDataset;
}
