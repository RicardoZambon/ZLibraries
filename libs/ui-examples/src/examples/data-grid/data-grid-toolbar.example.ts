import { Component, Injectable, signal, WritableSignal } from '@angular/core';
import { ButtonComponent, ButtonRefreshComponent } from '@zambon-dev/ui/framework';
import { DataGridComponent, DataGridDataset, IGridColumn, IListParameters } from '@zambon-dev/ui/library';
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
 * Turn on `showButtons` and project a toolbar into the `buttons` slot above the rows. It is for a
 * grid that is only a part of a page, such as a child list in a form. The buttons are the ribbon's,
 * with small icons. The actions of a list page go in the ribbon instead.
 */
@Component({
  selector: 'example-data-grid-toolbar',
  imports: [ButtonComponent, ButtonRefreshComponent, DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: OrdersDataset }],
  template: `
    <div class="p-4 max-w-5xl">
      <div class="h-96">
        <lib-data-grid [showButtons]="true">
          <ng-container buttons>
            <framework-button
              icon="fa-plus"
              iconSize="small"
              label="Add order"
              (action)="lastEvent.set('Add order')"
            ></framework-button>
            <framework-button-refresh iconSize="small"></framework-button-refresh>
          </ng-container>
        </lib-data-grid>
      </div>
      <p class="mt-2" aria-live="polite">{{ lastEvent() }}</p>
    </div>
  `,
})
export class DataGridToolbarExample {
  protected readonly lastEvent: WritableSignal<string> = signal('Use the toolbar above the rows.');
}
