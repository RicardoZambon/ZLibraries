import { Component, inject, Injectable, OnInit, TemplateRef, ViewChild } from '@angular/core';
import {
  BadgeComponent,
  DataGridComponent,
  DataGridDataset,
  IGridColumn,
  IListParameters,
} from '@zambon-dev/ui/library';
import { Observable } from 'rxjs';
import { DemoOrder, DemoOrdersApi, DemoOrdersPage } from './demo-orders';

@Injectable()
class OrdersDataset extends DataGridDataset {
  private readonly api: DemoOrdersApi = new DemoOrdersApi(200);

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '6rem' },
    // Filled in with a template by the component below.
    { field: 'customer.name', headerName: 'Customer', size: 'minmax(13rem, 1fr)' },
    { field: 'product', headerName: 'Product', size: 'minmax(10rem, 1fr)' },
    { field: 'quantity', headerName: 'Qty', size: '7rem' },
    // `customClass` adds classes to every cell of the column; a type still formats the value.
    {
      field: 'total',
      headerName: 'Total',
      type: 'currency',
      currency: 'BRL',
      size: '8.5rem',
      customClass: 'font-semibold',
    },
    { field: 'paid', headerName: 'Payment', size: '7rem' },
  ];

  constructor() {
    super();
    this.configs = { ...this.configs, rowHeight: 56 };
  }

  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    return this.api.list(parameters);
  }
}

/**
 * A column's `template` draws its cells yourself, and wins over `type`. The template receives the
 * row as `rowData` and the column as `column`. Here the customer gets initials and a city, the
 * quantity a small bar, and the payment a badge.
 */
@Component({
  selector: 'example-data-grid-custom-cells',
  imports: [BadgeComponent, DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: OrdersDataset }],
  template: `
    <div class="p-4 max-w-5xl h-96">
      <lib-data-grid></lib-data-grid>
    </div>

    <ng-template #customerCell let-order="rowData">
      <span class="flex items-center gap-2 min-w-0">
        <span class="initials" aria-hidden="true">{{ initials(order) }}</span>
        <span class="min-w-0">
          <span class="block truncate leading-tight">{{ order.customer?.name }}</span>
          <span class="block truncate text-sm leading-tight subtle">{{ order.customer?.city }}</span>
        </span>
      </span>
    </ng-template>

    <ng-template #quantityCell let-order="rowData">
      <span class="flex items-center gap-2">
        <span class="w-4 text-end">{{ order.quantity }}</span>
        <span class="bar" aria-hidden="true"><span [style.width.%]="order.quantity * 20"></span></span>
      </span>
    </ng-template>

    <ng-template #paymentCell let-order="rowData">
      <lib-badge [intent]="order.paid ? 'success' : 'neutral'">{{ order.paid ? 'Paid' : 'Pending' }}</lib-badge>
    </ng-template>
  `,
  styles: `
    .subtle {
      color: var(--color-content-secondary);
    }

    .initials {
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      width: 2rem;
      height: 2rem;
      border-radius: 9999px;
      background-color: var(--color-surface-inset);
      font-size: 0.75rem;
      font-weight: 600;
    }

    .bar {
      display: block;
      width: 3rem;
      height: 0.375rem;
      overflow: hidden;
      border-radius: 9999px;
      background-color: var(--color-surface-inset);

      span {
        display: block;
        height: 100%;
        background-color: var(--color-accent);
      }
    }
  `,
})
export class DataGridCustomCellsExample implements OnInit {
  // `static: true` makes each template ready in `ngOnInit`, before the grid draws its first row.
  @ViewChild('customerCell', { static: true }) private readonly customerCell!: TemplateRef<unknown>;
  @ViewChild('quantityCell', { static: true }) private readonly quantityCell!: TemplateRef<unknown>;
  @ViewChild('paymentCell', { static: true }) private readonly paymentCell!: TemplateRef<unknown>;

  private readonly dataset: DataGridDataset = inject(DataGridDataset);

  public ngOnInit(): void {
    const templates: Record<string, TemplateRef<unknown>> = {
      'customer.name': this.customerCell,
      quantity: this.quantityCell,
      paid: this.paymentCell,
    };
    this.dataset.columns = this.dataset.columns.map((column: IGridColumn) =>
      templates[column.field] ? { ...column, template: templates[column.field] } : column,
    );
  }

  protected initials(order: DemoOrder): string {
    return (order.customer?.name ?? '')
      .split(' ')
      .map((part: string) => part[0])
      .join('')
      .slice(0, 2);
  }
}
