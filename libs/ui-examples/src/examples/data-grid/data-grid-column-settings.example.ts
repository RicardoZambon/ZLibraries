import { Component, Injectable } from '@angular/core';
import { DataGridComponent, DataGridDataset, IGridColumn } from '@zambon-dev/ui/library';
import { Observable, of } from 'rxjs';

interface CustomerRow {
  id: number;
  name: string;
  city: string;
  email: string;
  phone: string;
  balance: number;
  since: string;
}

/**
 * Hide and show columns, resize them, and keep both across reloads. The name always shows, Phone
 * starts hidden and the actions column cannot be hidden.
 */
@Injectable()
class CustomersDataset extends DataGridDataset {
  public override columns: IGridColumn[] = [
    { field: 'name', headerName: 'Name', size: 'minmax(10rem, 1fr)', hideable: false },
    { field: 'city', headerName: 'City', size: '9rem' },
    { field: 'email', headerName: 'Email', size: 'minmax(12rem, 1fr)' },
    { field: 'phone', headerName: 'Phone', size: '9rem', hidden: true },
    { field: 'balance', headerName: 'Balance', type: 'currency', currency: 'BRL', size: '9rem' },
    { field: 'since', headerName: 'Customer since', type: 'date', size: '9rem' },
    {
      field: '',
      headerName: '',
      type: 'actions',
      actions: [{ icon: 'fa-solid fa-pen', label: 'Edit', handler: (): void => undefined }],
    },
  ];

  constructor() {
    super();
    this.configs = {
      ...this.configs,
      columnChooser: true,
      resizableColumns: true,
      columnsStateKey: 'example-customers',
      gridLabel: 'Customers',
    };
  }

  public getData(): Observable<CustomerRow[]> {
    const cities: string[] = ['Lisbon', 'Porto', 'São Paulo', 'Recife', 'Curitiba'];
    return of(
      Array.from({ length: 12 }, (_: unknown, index: number) => ({
        id: index + 1,
        name: `Customer ${index + 1}`,
        city: cities[index % cities.length],
        email: `customer${index + 1}@example.com`,
        phone: `+55 11 9${String(1000 + index).padStart(4, '0')}-0000`,
        balance: 1250.5 * (index + 1),
        since: `20${10 + index}-0${(index % 9) + 1}-15`,
      })),
    );
  }
}

/**
 * The column chooser at the end of the header, a resize handle between headings, and the state
 * saved in `localStorage` under `zambon-dev.grid.example-customers`.
 */
@Component({
  selector: 'example-data-grid-column-settings',
  imports: [DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: CustomersDataset }],
  template: `
    <div class="p-4 max-w-5xl">
      <div class="h-80">
        <lib-data-grid></lib-data-grid>
      </div>
      <p class="mt-2">
        Drag the edge of a heading, or focus it and press the arrow keys. Double-click it to undo. Reload the page: the
        columns stay as you left them until you reset them.
      </p>
    </div>
  `,
})
export class DataGridColumnSettingsExample {}
