import { Component, inject, Injectable } from '@angular/core';
import {
  ButtonComponent,
  DataGridComponent,
  DataGridDataset,
  IGridColumn,
  IListParameters,
} from '@zambon-dev/ui/library';
import { Observable, throwError } from 'rxjs';
import { DemoOrdersApi, DemoOrdersPage } from './demo-orders';

/** The first request fails, as when the API is down. The next one answers. */
@Injectable()
class FlakyOrdersDataset extends DataGridDataset {
  private readonly api: DemoOrdersApi = new DemoOrdersApi(40, 250);

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '6rem' },
    // A dot path. Order 1002 has no customer, so its cell stays empty.
    { field: 'customer.name', headerName: 'Customer', size: 'minmax(10rem, 1fr)' },
    { field: 'product', headerName: 'Product', size: 'minmax(10rem, 1fr)' },
  ];

  private attempts = 0;

  constructor() {
    super();
    this.api.orders[1].customer = null;
  }

  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    this.attempts++;
    if (this.attempts === 1) {
      return throwError(() => new Error('The API is down.'));
    }
    return this.api.list(parameters);
  }
}

/**
 * When a load fails, the grid shows `messageOnFailed`, the first load included. `refresh()` tries
 * again.
 */
@Component({
  selector: 'example-data-grid-load-failure',
  imports: [ButtonComponent, DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: FlakyOrdersDataset }],
  template: `
    <div class="flex flex-col gap-3 p-4 max-w-3xl h-80">
      <div>
        <lib-button icon="fa-solid fa-rotate" (click)="retry()">Try again</lib-button>
      </div>
      <lib-data-grid class="flex-1"></lib-data-grid>
    </div>
  `,
})
export class DataGridLoadFailureExample {
  private readonly dataset: DataGridDataset = inject(DataGridDataset);

  protected retry(): void {
    this.dataset.refresh();
  }
}
