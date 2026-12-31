import { AfterViewInit, Component, inject, Injectable, signal, WritableSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ButtonComponent, ButtonDeleteComponent, ButtonRefreshComponent } from '@zambon-dev/ui/framework';
import { DataGridComponent, DataGridDataset, IGridColumn, IListParameters } from '@zambon-dev/ui/library';
import { Observable, of } from 'rxjs';
import { DemoOrdersApi, DemoOrdersPage, ORDER_STATUS_INTENTS, ORDER_STATUS_TEXTS } from './demo-orders';

/** The orders of one customer. The parent record is the customer, set in `parentEntityId`. */
@Injectable()
class CustomerOrdersDataset extends DataGridDataset {
  private readonly api: DemoOrdersApi = new DemoOrdersApi(500, 250);

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '6rem' },
    { field: 'product', headerName: 'Product', size: 'minmax(10rem, 1fr)' },
    { field: 'total', headerName: 'Total', type: 'currency', currency: 'BRL', size: '8.5rem' },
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
    // A real API takes the parent's ID in the URL, such as /customers/{id}/orders.
    return this.api.list({ ...parameters, filters: { ...parameters.filters, search: this.parentEntityId } });
  }
}

/**
 * The shape of a child list inside a details form: a shorter grid with the orders of the customer
 * the form shows, and its own actions in the grid's toolbar.
 */
@Component({
  selector: 'example-data-grid-child-list',
  imports: [ButtonComponent, ButtonDeleteComponent, ButtonRefreshComponent, DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: CustomerOrdersDataset }],
  template: `
    <div class="p-4 max-w-5xl h-80">
      <lib-data-grid [lazyLoadRows]="true" [showButtons]="true">
        <ng-container buttons>
          <framework-button icon="fa-plus" iconSize="small" label="Add order"></framework-button>
          <framework-button-delete
            iconSize="small"
            [action]="remove$"
            [disabled]="!hasSelection()"
          ></framework-button-delete>
          <framework-button-refresh iconSize="small"></framework-button-refresh>
        </ng-container>
      </lib-data-grid>
    </div>
  `,
})
export class DataGridChildListExample implements AfterViewInit {
  protected readonly hasSelection: WritableSignal<boolean> = signal(false);

  /** The work behind Delete. It runs once the user confirms; here it removes nothing. */
  protected readonly remove$: Observable<boolean> = of(true);

  private readonly dataset = inject(DataGridDataset);

  constructor() {
    this.dataset.selectedRowsChanged
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.hasSelection.set(this.dataset.selectedRowKeys.length > 0));
  }

  public ngAfterViewInit(): void {
    // A lazy grid waits to be told whose rows to show. In a details view, ChildList does this when
    // the record arrives; here the parent is the customer Ana Souza.
    this.dataset.parentEntityId = 'Ana Souza';
    this.dataset.refresh();
  }
}
