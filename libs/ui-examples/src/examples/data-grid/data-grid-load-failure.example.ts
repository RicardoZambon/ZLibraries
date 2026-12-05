import { Component, inject, Injectable } from '@angular/core';
import { ButtonComponent, DataGridComponent, DataGridDataset, IGridColumn } from '@zambon-dev/ui/library';
import { Observable, of, throwError } from 'rxjs';

/** The first request fails, as when the API is down. The next one answers. */
@Injectable()
class FlakyDataset extends DataGridDataset {
  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'ID', size: '5rem' },
    // A dot path. Order 2 has no customer, so its cell stays empty.
    { field: 'customer.name', headerName: 'Customer', size: 'minmax(10rem, 1fr)' },
  ];

  private attempts = 0;

  public getData(): Observable<unknown[]> {
    this.attempts++;
    if (this.attempts === 1) {
      return throwError(() => new Error('The API is down.'));
    }
    return of([
      { id: 1, customer: { name: 'Ada Lovelace' } },
      { id: 2, customer: null },
      { id: 3, customer: { name: 'Alan Turing' } },
    ]);
  }
}

/**
 * When a load fails, the grid shows `messageOnFailed`, the first load included. `refresh()` tries
 * again.
 */
@Component({
  selector: 'example-data-grid-load-failure',
  imports: [ButtonComponent, DataGridComponent],
  providers: [{ provide: DataGridDataset, useClass: FlakyDataset }],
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
