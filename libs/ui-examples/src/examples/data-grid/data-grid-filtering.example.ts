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
import { DemoOrdersApi, DemoOrdersPage, ORDER_STATUS_INTENTS, ORDER_STATUS_TEXTS, OrderStatus } from './demo-orders';

/**
 * The filters reach `getData` in `parameters.filters`, the way they would reach your API's query
 * string. The fake API filters, then returns the block and the total of what matches.
 */
@Injectable()
class OrdersDataset extends DataGridDataset {
  private readonly api: DemoOrdersApi = new DemoOrdersApi(500, 250);

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '6rem' },
    { field: 'customer.name', headerName: 'Customer', size: 'minmax(10rem, 1fr)' },
    { field: 'customer.city', headerName: 'City', size: '9rem' },
    { field: 'product', headerName: 'Product', size: 'minmax(10rem, 1fr)' },
    {
      field: 'status',
      headerName: 'Status',
      type: 'badge',
      enumValues: ORDER_STATUS_TEXTS,
      badgeIntents: ORDER_STATUS_INTENTS,
      size: '7.5rem',
    },
  ];

  constructor() {
    super();
    this.configs = {
      ...this.configs,
      showTotalRows: true,
      messageOnEmpty: 'No orders match the filters.',
    };
  }

  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    return this.api.list(parameters);
  }
}

/**
 * Search and a status filter above the grid. Each change calls `setFilters`, which reloads from the
 * first block. Search waits until typing pauses. The total follows the filters, and a search with
 * no match shows `messageOnEmpty`.
 */
@Component({
  selector: 'example-data-grid-filtering',
  imports: [ButtonComponent, DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: OrdersDataset }],
  template: `
    <div class="flex flex-col gap-3 p-4 max-w-5xl">
      <div class="flex flex-wrap items-end gap-2">
        <label class="flex flex-col text-sm">
          Search
          <input
            #searchBox
            type="text"
            class="form-input field"
            placeholder="Customer, city or product"
            [value]="search()"
            (input)="typed$.next(searchBox.value)"
          />
        </label>
        <label class="flex flex-col text-sm">
          Status
          <select #statusBox class="form-input field select" [value]="status()" (change)="setStatus(statusBox.value)">
            <option value="">All</option>
            @for (option of statuses; track option.value) {
              <option [value]="option.value">{{ option.text }}</option>
            }
          </select>
        </label>
        <lib-button icon="fa-solid fa-xmark" [disabled]="!search() && !status()" (click)="clear()">
          Clear filters
        </lib-button>
      </div>
      <div class="h-80">
        <lib-data-grid></lib-data-grid>
      </div>
      <p class="text-sm">Try "lisbon", "chair" or "zzz".</p>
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
export class DataGridFilteringExample {
  protected readonly statuses: { value: string; text: string }[] = [
    { value: String(OrderStatus.Open), text: 'Open' },
    { value: String(OrderStatus.Shipped), text: 'Shipped' },
    { value: String(OrderStatus.Delivered), text: 'Delivered' },
    { value: String(OrderStatus.Cancelled), text: 'Cancelled' },
  ];

  protected readonly search: WritableSignal<string> = signal('');
  protected readonly status: WritableSignal<string> = signal('');

  /** Each keystroke. The grid reloads once typing pauses for 300ms. */
  protected readonly typed$: Subject<string> = new Subject<string>();

  private readonly dataset: DataGridDataset = inject(DataGridDataset);

  constructor() {
    this.typed$.pipe(debounceTime(300), takeUntilDestroyed(inject(DestroyRef))).subscribe((search: string) => {
      this.search.set(search);
      this.apply();
    });
  }

  protected setStatus(status: string): void {
    this.status.set(status);
    this.apply();
  }

  protected clear(): void {
    this.search.set('');
    this.status.set('');
    this.apply();
  }

  private apply(): void {
    // Leave out an empty filter, as a query string would.
    const filters: Record<string, string> = {};
    if (this.search().trim()) {
      filters['search'] = this.search().trim();
    }
    if (this.status()) {
      filters['status'] = this.status();
    }
    this.dataset.setFilters(filters);
  }
}
