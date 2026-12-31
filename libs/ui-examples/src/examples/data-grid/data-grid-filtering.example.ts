import { Component, Injectable } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ButtonFiltersComponent, ButtonRefreshComponent } from '@zambon-dev/ui/framework';
import {
  CatalogSelectComponent,
  DataGridComponent,
  DataGridDataset,
  FormGroupComponent,
  FormInputGroupComponent,
  IGridColumn,
  IListParameters,
  RibbonComponent,
  RibbonGroupComponent,
} from '@zambon-dev/ui/library';
import { Observable } from 'rxjs';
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
 * The Filter button opens the fields in a modal and applies them to the grid. Each change reloads
 * from the first block. The icon turns amber and a Clear button shows while a filter is on. The
 * total follows the filters, and a search with no match shows `messageOnEmpty`.
 *
 * In an application, move the button and its fields to a component that extends `FiltersBase`.
 */
@Component({
  selector: 'example-data-grid-filtering',
  imports: [
    ButtonFiltersComponent,
    ButtonRefreshComponent,
    CatalogSelectComponent,
    DataGridComponent,
    FormGroupComponent,
    FormInputGroupComponent,
    ReactiveFormsModule,
    RibbonComponent,
    RibbonGroupComponent,
  ],
  providers: [{ provide: DataGridDataset, useClass: OrdersDataset }],
  template: `
    <div class="p-4 max-w-5xl">
      <lib-ribbon>
        <lib-ribbon-group label="General">
          <framework-button-filters modalSize="xl" modalTitle="Filter orders" [formGroup]="filterForm">
            <lib-form-group>
              <lib-form-input-group controlName="search" label="Search" [maxLength]="200"></lib-form-input-group>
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

      <div class="mt-4 h-80">
        <lib-data-grid></lib-data-grid>
      </div>
      <p class="mt-2 text-sm">Search for "lisbon", "chair" or "zzz".</p>
    </div>
  `,
})
export class DataGridFilteringExample {
  protected readonly statuses: { display: string; value: string }[] = [
    { display: 'Open', value: String(OrderStatus.Open) },
    { display: 'Shipped', value: String(OrderStatus.Shipped) },
    { display: 'Delivered', value: String(OrderStatus.Delivered) },
    { display: 'Cancelled', value: String(OrderStatus.Cancelled) },
  ];

  /** The control names are the filter names the API reads. `statusName` only holds the text shown. */
  protected readonly filterForm = new FormGroup({
    search: new FormControl<string | null>(null),
    status: new FormControl<string | null>(null),
    statusName: new FormControl<string | null>(null),
  });
}
