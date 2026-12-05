import { Component, Injectable } from '@angular/core';
import { DataGridComponent, DataGridDataset, IGridColumn } from '@zambon-dev/ui/library';
import { Observable, of } from 'rxjs';

interface OrderRow {
  id: number;
  customer: string;
  city: string;
  country: string;
  email: string;
  product: string;
  quantity: number;
  total: number;
  discount: number;
  ordered: string;
  shipped: boolean;
}

/**
 * Many columns in a compact grid, wider than the screen, with the customer pinned at the start.
 * Multi-select, so Ctrl+C copies the ticked rows.
 */
@Injectable()
class OrdersDataset extends DataGridDataset {
  public override columns: IGridColumn[] = [
    { field: 'customer', headerName: 'Customer', size: '12rem' },
    { field: 'id', headerName: 'Order', type: 'number', size: '6rem' },
    { field: 'city', headerName: 'City', size: '9rem' },
    { field: 'country', headerName: 'Country', size: '8rem' },
    { field: 'email', headerName: 'Email', size: '16rem' },
    { field: 'product', headerName: 'Product', size: '12rem' },
    { field: 'quantity', headerName: 'Quantity', type: 'number', size: '6rem' },
    { field: 'total', headerName: 'Total', type: 'currency', currency: 'BRL', size: '9rem' },
    { field: 'discount', headerName: 'Discount', type: 'percent', size: '6rem' },
    { field: 'ordered', headerName: 'Ordered', type: 'date', size: '8rem' },
    { field: 'shipped', headerName: 'Shipped', type: 'boolean', size: '6rem' },
  ];

  constructor() {
    super();
    this.configs = {
      ...this.configs,
      density: 'compact',
      pinFirstColumn: true,
      multiSelect: true,
      gridLabel: 'Orders',
    };
  }

  public getData(): Observable<OrderRow[]> {
    const customers: string[] = ['Ana Souza', 'Bruno Lima', 'Carla Dias', 'Diego Alves', 'Elisa Rocha'];
    const cities: string[] = ['Lisbon', 'Porto', 'São Paulo', 'Recife', 'Curitiba'];
    const products: string[] = ['Desk lamp', 'Office chair', 'Notebook stand', 'Monitor arm', 'Keyboard'];
    return of(
      Array.from({ length: 30 }, (_: unknown, index: number) => ({
        id: 1001 + index,
        customer: customers[index % customers.length],
        city: cities[index % cities.length],
        country: index % 5 < 2 ? 'Portugal' : 'Brazil',
        email: `${customers[index % customers.length].split(' ')[0].toLowerCase()}@example.com`,
        product: products[(index * 3) % products.length],
        quantity: (index % 4) + 1,
        total: 89.9 * ((index % 4) + 1),
        discount: (index % 3) * 0.05,
        ordered: `2026-${String((index % 12) + 1).padStart(2, '0')}-${String((index % 27) + 1).padStart(2, '0')}`,
        shipped: index % 3 !== 0,
      })),
    );
  }
}

/**
 * A compact grid with the first column pinned while the rest scrolls sideways. Tick rows and press
 * Ctrl+C (Cmd+C on a Mac) to copy them as tab-separated text, ready to paste into a spreadsheet.
 */
@Component({
  selector: 'example-data-grid-density-and-copy',
  imports: [DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: OrdersDataset }],
  template: `
    <div class="p-4 max-w-3xl">
      <div class="h-80">
        <lib-data-grid></lib-data-grid>
      </div>
      <p class="mt-2">
        Scroll sideways: the customer stays in place. Tick some rows, focus one and press Ctrl+C (Cmd+C on a Mac), then
        paste into a spreadsheet. With no row ticked, Ctrl+C copies the focused row. You can also drag over a cell's
        text to select and copy just that.
      </p>
    </div>
  `,
})
export class DataGridDensityAndCopyExample {}
