import { Component, Injectable } from '@angular/core';
import { DataGridComponent, DataGridDataset, IGridColumn, IListParameters } from '@zambon-dev/ui/library';
import { Observable } from 'rxjs';
import { DemoOrdersApi, DemoOrdersPage } from './demo-orders';

/**
 * Hide and show columns, resize them, and keep both across reloads. The order number always shows,
 * Email and Discount start hidden and the actions column cannot be hidden.
 */
@Injectable()
class OrdersDataset extends DataGridDataset {
  private readonly api: DemoOrdersApi = new DemoOrdersApi(200);

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '6rem', hideable: false },
    { field: 'customer.name', headerName: 'Customer', size: 'minmax(10rem, 1fr)' },
    { field: 'customer.city', headerName: 'City', size: '9rem' },
    { field: 'customer.email', headerName: 'Email', size: 'minmax(12rem, 1fr)', hidden: true },
    { field: 'product', headerName: 'Product', size: 'minmax(10rem, 1fr)' },
    { field: 'total', headerName: 'Total', type: 'currency', currency: 'BRL', size: '8.5rem' },
    { field: 'discount', headerName: 'Discount', type: 'percent', size: '6rem', hidden: true },
    { field: 'orderedOn', headerName: 'Ordered', type: 'date', utc: true, size: '8rem' },
    {
      field: '',
      headerName: '',
      type: 'actions',
      actions: [{ icon: 'fa-solid fa-pen', label: 'Edit', handler: (): void => undefined }],
    },
  ];

  constructor() {
    super();
    this.configs = {
      ...this.configs,
      columnChooser: true,
      resizableColumns: true,
      columnsStateKey: 'example-orders-columns',
      gridLabel: 'Orders',
    };
  }

  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    return this.api.list(parameters);
  }
}

/**
 * The column chooser at the end of the header, a resize handle between headings, and the state
 * saved in `localStorage` under `zambon-dev.grid.example-orders-columns`.
 */
@Component({
  selector: 'example-data-grid-column-settings',
  imports: [DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: OrdersDataset }],
  template: `
    <div class="p-4 max-w-5xl">
      <div class="h-80">
        <lib-data-grid></lib-data-grid>
      </div>
      <p class="mt-2">
        Drag the edge of a heading, or focus it and press the arrow keys. Double-click it to undo. Reload the page: the
        columns stay as you left them until you reset them.
      </p>
    </div>
  `,
})
export class DataGridColumnSettingsExample {}
