import { AfterViewInit, Component, inject, Injectable } from '@angular/core';
import {
  ButtonComponent,
  DataGridComponent,
  DataGridDataset,
  IGridColumn,
  IListParameters,
} from '@zambon-dev/ui/library';
import { Observable } from 'rxjs';
import { DemoOrdersApi, DemoOrdersPage, ORDER_STATUS_INTENTS, ORDER_STATUS_TEXTS } from './demo-orders';

/** The orders of one customer. The parent record is the customer, set in `parentEntityId`. */
@Injectable()
class CustomerOrdersDataset extends DataGridDataset {
  private readonly api: DemoOrdersApi = new DemoOrdersApi(500, 250);

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '6rem' },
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

  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    // A real API takes the parent's ID in the URL, such as /customers/{id}/orders.
    return this.api.list({ ...parameters, filters: { ...parameters.filters, search: this.parentEntityId } });
  }
}

/**
 * The shape of a child list inside a details form: a shorter grid with the orders of the customer
 * the form shows, and its own New and Remove actions.
 */
@Component({
  selector: 'example-data-grid-child-list',
  imports: [ButtonComponent, DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: CustomerOrdersDataset }],
  template: `
    <div class="p-4 max-w-5xl h-80">
      <lib-data-grid [lazyLoadRows]="true" [showButtons]="true">
        <div buttons class="flex gap-2">
          <lib-button intent="primary">
            <i class="fa-solid fa-plus"></i>
            New
          </lib-button>
          <lib-button intent="danger">
            <i class="fa-solid fa-trash"></i>
            Remove
          </lib-button>
        </div>
      </lib-data-grid>
    </div>
  `,
})
export class DataGridChildListExample implements AfterViewInit {
  private readonly dataset = inject(DataGridDataset);

  public ngAfterViewInit(): void {
    // A lazy grid waits to be told whose rows to show. In a details view, ChildList does this when
    // the record arrives; here the parent is the customer Ana Souza.
    this.dataset.parentEntityId = 'Ana Souza';
    this.dataset.refresh();
  }
}
