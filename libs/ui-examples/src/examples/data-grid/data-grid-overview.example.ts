import { Component, DestroyRef, inject, Injectable, signal, WritableSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ButtonComponent,
  DataGridComponent,
  DataGridDataset,
  IGridColumn,
  IListParameters,
} from '@zambon-dev/ui/library';
import { debounceTime, Observable, Subject } from 'rxjs';
import {
  DemoOrder,
  DemoOrderFilters,
  DemoOrdersApi,
  DemoOrdersPage,
  ORDER_STATUS_INTENTS,
  ORDER_STATUS_TEXTS,
  OrderStatus,
} from './demo-orders';

/**
 * Every feature at once: 500 orders loaded a block at a time, filters, typed columns, row actions,
 * multi-select, the column chooser, resizable columns and the total under the rows.
 */
@Injectable()
class OrdersDataset extends DataGridDataset {
  /** Stands in for your API service. It answers after 250ms, so the loading text shows. */
  public readonly api: DemoOrdersApi = new DemoOrdersApi(500, 250);

  /** What the last action did, shown under the grid. */
  public readonly lastEvent: WritableSignal<string> = signal('Double-click a row, or use the buttons.');

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '6rem', hideable: false },
    { field: 'customer.name', headerName: 'Customer', size: 'minmax(10rem, 1fr)' },
    { field: 'customer.city', headerName: 'City', size: '9rem', hidden: true },
    { field: 'product', headerName: 'Product', size: 'minmax(10rem, 1fr)' },
    { field: 'quantity', headerName: 'Qty', type: 'number', size: '4.5rem' },
    { field: 'total', headerName: 'Total', type: 'currency', currency: 'BRL', size: '8.5rem' },
    { field: 'discount', headerName: 'Discount', type: 'percent', size: '6rem', hidden: true },
    { field: 'orderedOn', headerName: 'Ordered', type: 'datetime', utc: true, size: '10rem' },
    {
      field: 'paid',
      headerName: 'Paid',
      type: 'boolean',
      trueText: 'Example-Orders-Paid',
      falseText: 'Example-Orders-NotPaid',
      size: '4.5rem',
    },
    {
      field: 'status',
      headerName: 'Status',
      type: 'badge',
      enumValues: ORDER_STATUS_TEXTS,
      badgeIntents: ORDER_STATUS_INTENTS,
      size: '7.5rem',
    },
    {
      field: '',
      headerName: '',
      type: 'actions',
      actions: [
        {
          icon: 'fa-solid fa-pen',
          label: 'Edit',
          handler: (order: DemoOrder): void => this.lastEvent.set(`Edit order ${order.id}`),
        },
        {
          icon: 'fa-solid fa-ban',
          label: 'Cancel order',
          intent: 'danger',
          // Only an open order that is not paid yet can be cancelled.
          visible: (order: DemoOrder): boolean => order.status === OrderStatus.Open && !order.paid,
          handler: (order: DemoOrder): void => this.cancel(order),
        },
      ],
    },
  ];

  constructor() {
    super();
    this.configs = {
      ...this.configs,
      gridLabel: 'Orders',
      multiSelect: true,
      selectOnClick: false,
      pinFirstColumn: true,
      showTotalRows: true,
      columnChooser: true,
      resizableColumns: true,
      columnsStateKey: 'example-orders-overview',
    };
  }

  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    return this.api.list(parameters);
  }

  /** Marks the ticked orders as paid, on the API and in the rows already shown. */
  public markSelectedAsPaid(): void {
    const keys: string[] = [...this.selectedRowKeys];
    keys.forEach((key: string) => {
      const order: DemoOrder = this.getRowData(key);
      this.saveOrder({ ...order, paid: true });
      this.updateRow(key, { ...order, paid: true });
    });
    this.clearSelection();
    this.lastEvent.set(`Marked ${keys.length} order(s) as paid`);
  }

  /** Deletes the ticked orders. The rows leave the grid without a reload, and the total drops. */
  public deleteSelected(): void {
    const keys: string[] = [...this.selectedRowKeys];
    const ids: number[] = keys.map((key: string) => this.getRowData(key).id);
    ids.forEach((id: number) =>
      this.api.orders.splice(
        this.api.orders.findIndex((o) => o.id === id),
        1,
      ),
    );
    this.removeKeys(keys, true);
    this.totalRows = (this.totalRows ?? keys.length) - keys.length;
    this.lastEvent.set(`Deleted ${keys.length} order(s)`);
  }

  private cancel(order: DemoOrder): void {
    const cancelled: DemoOrder = { ...order, status: OrderStatus.Cancelled };
    this.saveOrder(cancelled);
    this.updateRow(this.getRowInternalKey(order), cancelled);
    this.lastEvent.set(`Cancelled order ${order.id}`);
  }

  /** Writes the order back to the fake API, as a PUT would. */
  private saveOrder(order: DemoOrder): void {
    const index: number = this.api.orders.findIndex((saved: DemoOrder) => saved.id === order.id);
    const { customer, product, quantity, total, discount, orderedOn, paid, status } = order;
    this.api.orders[index] = { id: order.id, customer, product, quantity, total, discount, orderedOn, paid, status };
  }
}

/**
 * An orders screen. Search and the status filter reload the grid through `setFilters`. Scroll to
 * load the next block. Tick rows to mark them as paid or delete them; the toolbar buttons follow
 * the selection.
 */
@Component({
  selector: 'example-data-grid-overview',
  imports: [ButtonComponent, DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: OrdersDataset }],
  template: `
    <div class="p-4">
      <div class="h-[28rem]">
        <lib-data-grid [showButtons]="true">
          <div buttons class="flex flex-wrap items-end gap-2">
            <label class="flex flex-col text-sm">
              Search
              <input
                type="text"
                class="form-input field"
                placeholder="Customer, city or product"
                (input)="search$.next($any($event.target).value)"
              />
            </label>
            <label class="flex flex-col text-sm">
              Status
              <select class="form-input field select" (change)="setStatus($any($event.target).value)">
                <option value="">All</option>
                @for (status of statuses; track status.value) {
                  <option [value]="status.value">{{ status.text }}</option>
                }
              </select>
            </label>
            <span class="grow"></span>
            <lib-button icon="fa-solid fa-check" [disabled]="!selectedCount()" (click)="dataset.markSelectedAsPaid()">
              Mark as paid
            </lib-button>
            <lib-button
              icon="fa-solid fa-trash"
              intent="danger"
              [disabled]="!selectedCount()"
              (click)="dataset.deleteSelected()"
            >
              Delete
            </lib-button>
            <lib-button icon="fa-solid fa-rotate" ariaLabel="Refresh" (click)="dataset.refresh()"></lib-button>
          </div>
        </lib-data-grid>
      </div>
      <p class="mt-2" aria-live="polite">
        {{ dataset.lastEvent() }}
        @if (selectedCount()) {
          · {{ selectedCount() }} selected
        }
      </p>
    </div>
  `,
  styles: `
    /* The package styles a field's border and focus ring. A plain input or select here also takes
       the surface and text colours, so it follows the dark theme. */
    .field {
      margin-top: 0.25rem;
      border-width: 1px;
      border-radius: var(--radius-field);
      padding: 0.5rem 0.75rem;
      background-color: var(--color-surface-solid);
      color: var(--color-content-primary);
    }

    .select {
      padding-inline-end: 2rem;
    }
  `,
})
export class DataGridOverviewExample {
  protected readonly dataset: OrdersDataset = inject(DataGridDataset) as OrdersDataset;

  /** The search text as it is typed. The grid reloads once typing pauses. */
  protected readonly search$: Subject<string> = new Subject<string>();

  protected readonly statuses: { value: OrderStatus; text: string }[] = [
    { value: OrderStatus.Open, text: 'Open' },
    { value: OrderStatus.Shipped, text: 'Shipped' },
    { value: OrderStatus.Delivered, text: 'Delivered' },
    { value: OrderStatus.Cancelled, text: 'Cancelled' },
  ];

  protected readonly selectedCount: WritableSignal<number> = signal(0);

  private filters: DemoOrderFilters = {};

  constructor() {
    const destroyRef: DestroyRef = inject(DestroyRef);

    this.search$.pipe(debounceTime(300), takeUntilDestroyed(destroyRef)).subscribe((search: string) => {
      this.applyFilters({ ...this.filters, search: search || undefined });
    });
    this.dataset.selectedRowsChanged
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe(() => this.selectedCount.set(this.dataset.selectedRowKeys.length));
    this.dataset.rowActivated
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe((order: DemoOrder) => this.dataset.lastEvent.set(`Opened order ${order.id}`));
  }

  protected setStatus(status: string): void {
    this.applyFilters({ ...this.filters, status: status || undefined });
  }

  private applyFilters(filters: DemoOrderFilters): void {
    this.filters = filters;
    // Leave empty filters out, as a query string would.
    const active: Record<string, string> = Object.fromEntries(
      Object.entries(filters).filter((entry: [string, string | undefined]) => !!entry[1]),
    ) as Record<string, string>;
    this.dataset.setFilters(active);
  }
}
