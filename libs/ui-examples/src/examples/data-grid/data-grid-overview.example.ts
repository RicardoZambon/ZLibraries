import { Component, DestroyRef, inject, Injectable, signal, WritableSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  ButtonComponent,
  ButtonDeleteComponent,
  ButtonFiltersComponent,
  ButtonRefreshComponent,
} from '@zambon-dev/ui/framework';
import {
  CatalogSelectComponent,
  DataGridComponent,
  DataGridDataset,
  FormGroupComponent,
  IGridColumn,
  IListParameters,
  RibbonComponent,
  RibbonGroupComponent,
} from '@zambon-dev/ui/library';
import { defer, Observable, of } from 'rxjs';
import {
  DemoOrder,
  DemoOrdersApi,
  DemoOrdersPage,
  ORDER_STATUS_INTENTS,
  ORDER_STATUS_TEXTS,
  OrderStatus,
} from './demo-orders';

/**
 * Every feature at once: 500 orders loaded a block at a time, sorting by the headings, the quick
 * search, a filter, typed columns, row actions, multi-select, the column chooser, resizable columns
 * and the total under the rows.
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
      sortable: true,
      quickSearch: true,
      quickSearchText: 'Search orders',
    };
  }

  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    return this.api.list(parameters);
  }

  /** Marks the ticked orders as paid, on the API and in the rows already shown. */
  public markSelectedAsPaid(): void {
    const keys: string[] = this.selectedRowKeys;
    keys.forEach((key: string) => {
      const order: DemoOrder = this.getRowData(key);
      this.saveOrder({ ...order, paid: true });
      this.updateRow(key, { ...order, paid: true });
    });
    this.clearSelection();
    this.lastEvent.set(`Marked ${keys.length} order(s) as paid`);
  }

  /** Deletes the ticked orders on the API. */
  public deleteSelected(): boolean {
    const ids: Set<number> = new Set(this.selectedRowKeys.map((key: string) => this.getRowData(key).id));
    const remaining: DemoOrder[] = this.api.orders.filter((order: DemoOrder) => !ids.has(order.id));
    this.api.orders.splice(0, this.api.orders.length, ...remaining);
    this.lastEvent.set(`Deleted ${ids.size} order(s)`);
    return true;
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
 * An orders screen. The actions and the filter are in the ribbon, where a list page has them. Click a
 * heading to sort, and type in the search box above the rows: the grid sends both to the API. Scroll
 * to load the next block. Tick rows to mark them as paid or delete them; the ribbon buttons follow
 * the selection.
 */
@Component({
  selector: 'example-data-grid-overview',
  imports: [
    ButtonComponent,
    ButtonDeleteComponent,
    ButtonFiltersComponent,
    ButtonRefreshComponent,
    CatalogSelectComponent,
    DataGridComponent,
    FormGroupComponent,
    ReactiveFormsModule,
    RibbonComponent,
    RibbonGroupComponent,
  ],
  providers: [{ provide: DataGridDataset, useClass: OrdersDataset }],
  template: `
    <div class="p-4">
      <lib-ribbon>
        <lib-ribbon-group label="Orders">
          <framework-button
            icon="fa-check"
            label="Mark as paid"
            [disabled]="!selectedCount()"
            (action)="dataset.markSelectedAsPaid()"
          ></framework-button>
          <framework-button-delete [action]="delete$" [disabled]="!selectedCount()"></framework-button-delete>
        </lib-ribbon-group>
        <lib-ribbon-group label="General">
          <framework-button-filters modalSize="xl" modalTitle="Filter orders" [formGroup]="filterForm">
            <lib-form-group>
              <lib-catalog-select
                controlName="status"
                displayControlName="statusName"
                label="Status"
                [entriesList]="statuses"
                [searchable]="false"
              ></lib-catalog-select>
            </lib-form-group>
          </framework-button-filters>
          <framework-button-refresh></framework-button-refresh>
        </lib-ribbon-group>
      </lib-ribbon>

      <div class="mt-4 h-[28rem]">
        <lib-data-grid></lib-data-grid>
      </div>
      <p class="mt-2" aria-live="polite">
        {{ dataset.lastEvent() }}
        @if (selectedCount()) {
          · {{ selectedCount() }} selected
        }
      </p>
    </div>
  `,
})
export class DataGridOverviewExample {
  protected readonly dataset: OrdersDataset = inject(DataGridDataset) as OrdersDataset;

  protected readonly statuses: { display: string; value: string }[] = [
    { display: 'Open', value: String(OrderStatus.Open) },
    { display: 'Shipped', value: String(OrderStatus.Shipped) },
    { display: 'Delivered', value: String(OrderStatus.Delivered) },
    { display: 'Cancelled', value: String(OrderStatus.Cancelled) },
  ];

  protected readonly filterForm = new FormGroup({
    status: new FormControl<string | null>(null),
    statusName: new FormControl<string | null>(null),
  });

  /** The work behind Delete. It runs once the user confirms, and the button then reloads the grid. */
  protected readonly delete$: Observable<boolean> = defer(() => of(this.dataset.deleteSelected()));

  protected readonly selectedCount: WritableSignal<number> = signal(0);

  constructor() {
    const destroyRef: DestroyRef = inject(DestroyRef);

    this.dataset.selectedRowsChanged
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe(() => this.selectedCount.set(this.dataset.selectedRowKeys.length));
    this.dataset.rowActivated
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe((order: DemoOrder) => this.dataset.lastEvent.set(`Opened order ${order.id}`));
  }
}
