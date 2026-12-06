import { Component, Injectable } from '@angular/core';
import { DataGridComponent, DataGridDataset, IGridColumn, IListParameters } from '@zambon-dev/ui/library';
import { Observable } from 'rxjs';
import { DemoOrdersApi, DemoOrdersPage, ORDER_STATUS_INTENTS, ORDER_STATUS_TEXTS } from './demo-orders';

/**
 * Each column names a `type`, and the grid formats the value in the application's language.
 * Switch the language to see the amounts, dates and status texts change.
 */
@Injectable()
class OrdersDataset extends DataGridDataset {
  private readonly api: DemoOrdersApi = new DemoOrdersApi(500);

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '5rem' },
    { field: 'customer.name', headerName: 'Customer', size: 'minmax(10rem, 1fr)' },
    { field: 'quantity', headerName: 'Qty', size: '4.5rem', type: 'number' },
    { field: 'total', headerName: 'Total', size: '9rem', type: 'currency', currency: 'BRL' },
    { field: 'discount', headerName: 'Discount', size: '6rem', type: 'percent' },
    // The API sends UTC without a zone marker; `utc` shows it in the user's time zone.
    { field: 'orderedOn', headerName: 'Ordered', size: '11rem', type: 'datetime', utc: true },
    {
      field: 'paid',
      headerName: 'Paid',
      size: '5rem',
      type: 'boolean',
      trueText: 'Example-Orders-Paid',
      falseText: 'Example-Orders-NotPaid',
    },
    {
      field: 'status',
      headerName: 'Status',
      size: '8rem',
      type: 'badge',
      enumValues: ORDER_STATUS_TEXTS,
      badgeIntents: ORDER_STATUS_INTENTS,
    },
  ];

  constructor() {
    super();
    this.configs = { ...this.configs, showTotalRows: true };
  }

  /** Returns `{ items, totalRows }`, so the grid can show the total under the rows. */
  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    return this.api.list(parameters);
  }
}

/** Orders with formatted amounts, dates, a paid check and a status badge, and the total below. */
@Component({
  selector: 'example-data-grid-typed-columns',
  imports: [DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: OrdersDataset }],
  template: `
    <div class="p-4 max-w-5xl h-96">
      <lib-data-grid></lib-data-grid>
    </div>
  `,
})
export class DataGridTypedColumnsExample {}
