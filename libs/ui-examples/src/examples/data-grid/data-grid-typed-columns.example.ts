import { Component, Injectable } from '@angular/core';
import { DataGridComponent, DataGridDataset, IGridColumn } from '@zambon-dev/ui/library';
import { Observable, of } from 'rxjs';

interface OrderRow {
  id: number;
  customer: string;
  total: number;
  discount: number;
  createdOn: string;
  paid: boolean;
  status: number;
}

/**
 * Each column names a `type`, and the grid formats the value in the application's language.
 * Switch the language to see the amounts, dates and status texts change.
 */
@Injectable()
class OrdersDataset extends DataGridDataset {
  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '5rem' },
    { field: 'customer', headerName: 'Customer', size: 'minmax(10rem, 1fr)' },
    { field: 'total', headerName: 'Total', size: '9rem', type: 'currency', currency: 'BRL' },
    { field: 'discount', headerName: 'Discount', size: '6rem', type: 'percent' },
    // The API sends UTC without a zone marker; `utc` shows it in the user's time zone.
    { field: 'createdOn', headerName: 'Created', size: '11rem', type: 'datetime', utc: true },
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
      enumValues: { 1: 'Example-Orders-Open', 2: 'Example-Orders-Shipped', 3: 'Example-Orders-Cancelled' },
      badgeIntents: { 1: 'info', 2: 'success', 3: 'danger' },
    },
  ];

  constructor() {
    super();
    this.configs = { ...this.configs, showTotalRows: true };
  }

  /** Returns `{ items, totalRows }`, so the grid can show the total under the rows. */
  public getData(): Observable<{ items: OrderRow[]; totalRows: number }> {
    return of({
      items: [
        {
          id: 1041,
          customer: 'Acme Industries',
          total: 1234.5,
          discount: 0.1,
          createdOn: '2026-12-01T13:05:00',
          paid: true,
          status: 2,
        },
        {
          id: 1042,
          customer: 'Globex',
          total: 89.9,
          discount: 0,
          createdOn: '2026-12-03T18:40:00',
          paid: false,
          status: 1,
        },
        {
          id: 1043,
          customer: 'Initech',
          total: 25780,
          discount: 0.125,
          createdOn: '2026-12-04T09:15:00',
          paid: false,
          status: 3,
        },
      ],
      totalRows: 1248,
    });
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
