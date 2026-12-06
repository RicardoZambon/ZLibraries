import { Component, inject, Injectable, signal, WritableSignal } from '@angular/core';
import {
  ButtonComponent,
  DataGridComponent,
  DataGridDataset,
  IGridColumn,
  IListParameters,
} from '@zambon-dev/ui/library';
import { Observable } from 'rxjs';
import { DemoOrdersApi, DemoOrdersPage } from './demo-orders';

@Injectable()
class OrdersDataset extends DataGridDataset {
  public readonly api: DemoOrdersApi = new DemoOrdersApi(80);

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '6rem' },
    { field: 'customer.name', headerName: 'Customer', size: 'minmax(10rem, 1fr)' },
    { field: 'product', headerName: 'Product', size: 'minmax(10rem, 1fr)' },
    { field: 'total', headerName: 'Total', type: 'currency', currency: 'BRL', size: '8.5rem' },
  ];

  constructor() {
    super();
    this.configs = {
      ...this.configs,
      // The texts are translation keys or plain text. The framework's provider uses keys.
      loadingDisplayText: 'Loading orders...',
      messageOnEmpty: 'This customer has no orders yet.',
    };
  }

  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    return this.api.list(parameters);
  }
}

/**
 * The states between the rows: `loadingDisplayText` while a load runs, and `messageOnEmpty` when it
 * returns nothing. Each button reloads against a slower or an empty API.
 */
@Component({
  selector: 'example-data-grid-loading-and-empty',
  imports: [ButtonComponent, DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: OrdersDataset }],
  template: `
    <div class="flex flex-col gap-3 p-4 max-w-5xl">
      <div class="flex flex-wrap gap-2">
        <lib-button icon="fa-solid fa-hourglass-half" (click)="load(3000, false)">Load slowly</lib-button>
        <lib-button icon="fa-solid fa-inbox" (click)="load(0, true)">Load nothing</lib-button>
        <lib-button icon="fa-solid fa-rotate" (click)="load(0, false)">Load normally</lib-button>
      </div>
      <div class="h-72">
        <lib-data-grid></lib-data-grid>
      </div>
      <p aria-live="polite">{{ lastEvent() }}</p>
    </div>
  `,
})
export class DataGridLoadingAndEmptyExample {
  protected readonly lastEvent: WritableSignal<string> = signal('Pick a button to reload the grid.');

  private readonly dataset: OrdersDataset = inject(DataGridDataset) as OrdersDataset;

  protected load(latency: number, empty: boolean): void {
    this.dataset.api.latency = latency;
    // The fake API filters by search; nothing matches this one.
    this.dataset.setFilters(empty ? { search: 'no such order' } : {});
    this.lastEvent.set(empty ? 'Loaded an empty list.' : latency ? 'Loading for 3 seconds...' : 'Loaded the orders.');
  }
}
