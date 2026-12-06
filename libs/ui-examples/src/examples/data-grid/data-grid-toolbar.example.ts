import { Component, inject, Injectable, signal, WritableSignal } from '@angular/core';
import {
  ButtonComponent,
  DataGridComponent,
  DataGridDataset,
  IGridColumn,
  IListParameters,
} from '@zambon-dev/ui/library';
import { Observable } from 'rxjs';
import { DemoOrdersApi, DemoOrdersPage, ORDER_STATUS_INTENTS, ORDER_STATUS_TEXTS } from './demo-orders';

@Injectable()
class OrdersDataset extends DataGridDataset {
  private readonly api: DemoOrdersApi = new DemoOrdersApi(200, 250);

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '6rem' },
    { field: 'customer.name', headerName: 'Customer', size: 'minmax(10rem, 1fr)' },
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

  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    return this.api.list(parameters);
  }
}

/**
 * Turn on `showButtons` and project a toolbar into the `buttons` slot above the rows. Refresh
 * reloads from the first block.
 */
@Component({
  selector: 'example-data-grid-toolbar',
  imports: [ButtonComponent, DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: OrdersDataset }],
  template: `
    <div class="p-4 max-w-5xl">
      <div class="h-96">
        <lib-data-grid [showButtons]="true">
          <div buttons class="flex gap-2">
            <lib-button icon="fa-solid fa-plus" intent="primary" (click)="lastEvent.set('New order')">
              New order
            </lib-button>
            <lib-button icon="fa-solid fa-rotate" (click)="refresh()">Refresh</lib-button>
          </div>
        </lib-data-grid>
      </div>
      <p class="mt-2" aria-live="polite">{{ lastEvent() }}</p>
    </div>
  `,
})
export class DataGridToolbarExample {
  protected readonly lastEvent: WritableSignal<string> = signal('Use the toolbar above the rows.');

  private readonly dataset: DataGridDataset = inject(DataGridDataset);

  protected refresh(): void {
    this.dataset.refresh();
    this.lastEvent.set('Reloaded from the first block');
  }
}
