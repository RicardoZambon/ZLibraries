import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { Observable, Subject } from 'rxjs';
import { OnPushRender, renderUnderOnPush } from '../../../testing';
import { IGridColumn } from '../../models';
import { DataGridConfigsProvider, GridConfigsProvider } from '../../services/configs-providers';
import { DataGridDataset } from '../../services/datasets/data-grid.dataset';
import { DataGridComponent } from './data-grid.component';

/** The rows arrive through a Subject the spec controls, after the grid first painted. */
@Injectable()
class SubjectDataset extends DataGridDataset {
  public static response: Subject<unknown[]>;

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'ID', size: '4rem' },
    { field: 'customer.name', headerName: 'Customer', size: '1fr' },
  ];

  public getData(): Observable<unknown[]> {
    return SubjectDataset.response.asObservable();
  }
}

/**
 * The grid's messages follow a load that finishes long after the first paint. A first load that
 * failed used to leave the grid blank: the template waited for a successful load before it
 * showed any message, the failure message included.
 */
describe(`${DataGridComponent.name} under an OnPush ancestor`, () => {
  function text(render: OnPushRender<DataGridComponent>): string {
    return render.element.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  }

  beforeEach(() => {
    // The grid and its rows observe their size, and jsdom has no ResizeObserver.
    globalThis.ResizeObserver = class {
      public observe(): void {
        return undefined;
      }
      public unobserve(): void {
        return undefined;
      }
      public disconnect(): void {
        return undefined;
      }
    } as unknown as typeof ResizeObserver;

    SubjectDataset.response = new Subject<unknown[]>();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideTranslateService(),
        { provide: GridConfigsProvider, useClass: DataGridConfigsProvider },
        { provide: DataGridConfigsProvider, useClass: DataGridConfigsProvider },
        { provide: DataGridDataset, useClass: SubjectDataset },
      ],
    });
  });

  it('shows the failure message when the first load fails', async () => {
    const render: OnPushRender<DataGridComponent> = renderUnderOnPush(DataGridComponent);
    await render.fixture.whenStable();

    SubjectDataset.response.error(new Error('Server down'));
    await render.fixture.whenStable();

    expect(text(render)).toContain('The records could not be loaded.');
    expect(render.element.querySelector('.loading')).toBeNull();
  });

  it('shows an empty cell for a dot path through a null value, instead of breaking the row', async () => {
    const render: OnPushRender<DataGridComponent> = renderUnderOnPush(DataGridComponent);
    await render.fixture.whenStable();

    SubjectDataset.response.next([
      { id: 1, customer: { name: 'Ada' } },
      { id: 2, customer: null },
    ]);
    SubjectDataset.response.complete();
    await render.fixture.whenStable();

    const rows: HTMLElement[] = Array.from(render.element.querySelectorAll<HTMLElement>('lib-data-grid-row'));
    // Cells sit side by side with no text between them, so the row reads "1Ada".
    expect(rows.map((row: HTMLElement) => row.textContent?.replace(/\s+/g, ''))).toEqual(['1Ada', '2']);
  });

  it('drops its outline when the configs say hideBorders', async () => {
    const dataset: DataGridDataset = TestBed.inject(DataGridDataset);
    dataset.configs.hideBorders = true;

    const render: OnPushRender<DataGridComponent> = renderUnderOnPush(DataGridComponent);
    await render.fixture.whenStable();

    expect(render.element.classList.contains('hide-borders')).toBe(true);
  });
});
