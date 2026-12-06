import { Component, inject, Injectable, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { DataGridComponent, DataGridDataset, IGridColumn, IListParameters } from '@zambon-dev/ui/library';
import { Observable } from 'rxjs';
import { DemoOrdersApi, DemoOrdersPage } from './demo-orders';

/** Multi-select and the row height are dataset configs, set once in the constructor. */
@Injectable()
class TallRowsDataset extends DataGridDataset {
  private readonly api: DemoOrdersApi = new DemoOrdersApi(150);

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'Order', size: '6rem' },
    { field: 'customer.name', headerName: 'Customer', size: 'minmax(12rem, 1fr)' },
    { field: 'product', headerName: 'Product', size: 'minmax(10rem, 1fr)' },
    { field: 'total', headerName: 'Total', type: 'currency', currency: 'BRL', size: '8.5rem' },
  ];

  constructor() {
    super();
    this.configs = { ...this.configs, multiSelect: true, rowHeight: 56 };
  }

  public getData(parameters: IListParameters): Observable<DemoOrdersPage> {
    return this.api.list(parameters);
  }
}

/**
 * Multi-select over rows taller than the default, the height a row needs once a cell shows two
 * lines. The customer cell is a template with the name and the email. The selection checkbox stays
 * centred in the row.
 */
@Component({
  selector: 'example-data-grid-multi-select',
  imports: [DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: TallRowsDataset }],
  template: `
    <div class="p-4 max-w-5xl h-96">
      <lib-data-grid></lib-data-grid>
    </div>

    <ng-template #customerCell let-order="rowData">
      <span class="block truncate font-medium leading-tight">{{ order.customer?.name }}</span>
      <span class="block truncate text-sm leading-tight subtle">{{ order.customer?.email }}</span>
    </ng-template>
  `,
  styles: `
    .subtle {
      color: var(--color-content-secondary);
    }
  `,
})
export class DataGridMultiSelectExample implements OnInit {
  /** `static: true` makes the template ready in `ngOnInit`, before the grid draws its first row. */
  @ViewChild('customerCell', { static: true }) private readonly customerCell!: TemplateRef<unknown>;

  private readonly dataset: DataGridDataset = inject(DataGridDataset);

  public ngOnInit(): void {
    this.dataset.columns = this.dataset.columns.map((column: IGridColumn) =>
      column.field === 'customer.name' ? { ...column, template: this.customerCell } : column,
    );
  }
}
