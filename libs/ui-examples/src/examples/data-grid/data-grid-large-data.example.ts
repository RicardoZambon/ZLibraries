import { Component, DestroyRef, inject, Injectable, signal, WritableSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DataGridComponent, DataGridDataset, IGridColumn, IListParameters } from '@zambon-dev/ui/library';
import { Observable } from 'rxjs';
import { DemoOrdersApi, DemoOrdersPage, ORDER_STATUS_INTENTS, ORDER_STATUS_TEXTS } from './demo-orders';

/** 10,000 orders behind an API that takes 400ms to answer each block. */
@Injectable()
class ManyOrdersDataset extends DataGridDataset {
  private readonly api: DemoOrdersApi = new DemoOrdersApi(10_000, 400);

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', type: 'number', size: '6rem' },
    { field: 'customer.name', headerName: 'Customer', size: 'minmax(10rem, 1fr)' },
    { field: 'product', headerName: 'Product', size: 'minmax(10rem, 1fr)' },
    { field: 'total', headerName: 'Total', type: 'currency', currency: 'BRL', size: '8.5rem' },
    { field: 'orderedOn', headerName: 'Ordered', type: 'date', utc: true, size: '8rem' },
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
    this.configs = { ...this.configs, showTotalRows: true, gridLabel: 'Orders' };
  }

  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    return this.api.list(parameters);
  }
}

/**
 * The grid asks for one block at a time as you scroll, 100 rows by default, and only draws the
 * rows in view. Scroll fast to the end of what is loaded: the next block shows the loading text
 * until it arrives. The line under the grid counts what has been loaded so far.
 */
@Component({
  selector: 'example-data-grid-large-data',
  imports: [DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: ManyOrdersDataset }],
  template: `
    <div class="p-4 max-w-5xl">
      <div class="h-96">
        <lib-data-grid></lib-data-grid>
      </div>
      <p class="mt-2">{{ loaded() }} of {{ total() }} orders loaded.</p>
    </div>
  `,
})
export class DataGridLargeDataExample {
  protected readonly loaded: WritableSignal<number> = signal(0);
  protected readonly total: WritableSignal<number> = signal(0);

  private readonly dataset: DataGridDataset = inject(DataGridDataset);

  constructor() {
    // `loadFinished` fires after each block, with `true` when it arrived.
    this.dataset.loadFinished.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe(() => {
      this.loaded.set(this.dataset.loadedRows?.length ?? 0);
      this.total.set(this.dataset.totalRows ?? 0);
    });
  }
}
