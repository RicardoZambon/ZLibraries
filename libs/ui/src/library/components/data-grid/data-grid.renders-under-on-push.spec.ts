import { Component, Injectable, TemplateRef, ViewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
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

/** Hands the dataset a cell template, the way a consumer view passes its own. */
@Component({
  template: `<ng-template #total let-rowData="rowData">Custom {{ rowData.total }}</ng-template>`,
})
class TemplateHostComponent {
  @ViewChild('total', { static: true }) public total!: TemplateRef<unknown>;
}

type TypedResponse = unknown[] | { items: unknown[]; totalRows: number };

/** Typed columns, fed through a Subject so the rows and the total arrive after the first paint. */
@Injectable()
class TypedDataset extends DataGridDataset {
  public static response: Subject<TypedResponse>;
  public static totalTemplate?: TemplateRef<unknown>;

  public override columns: IGridColumn[] = [
    { field: 'id', headerName: 'ID', size: '4rem' },
    { field: 'total', headerName: 'Total', type: 'currency', currency: 'BRL' },
    { field: 'amount', headerName: 'Amount', type: 'number' },
    { field: 'created', headerName: 'Created', type: 'date' },
    { field: 'paid', headerName: 'Paid', type: 'boolean', trueText: 'Paid-Yes', falseText: 'Paid-No' },
    {
      field: 'status',
      headerName: 'Status',
      type: 'badge',
      enumValues: { 1: 'Status-Open', 2: 'Status-Paid' },
      badgeIntents: { 2: 'success' },
    },
    {
      field: 'total',
      headerName: 'Templated',
      type: 'currency',
      currency: 'BRL',
      template: TypedDataset.totalTemplate,
    },
  ];

  constructor() {
    super();
    this.configs = { ...this.configs, showTotalRows: true };
  }

  public getData(): Observable<TypedResponse> {
    return TypedDataset.response.asObservable();
  }
}

/**
 * Typed cells format the value in the application language and follow a language switch. The
 * total-rows footer follows a load that finishes after the first paint.
 */
describe(`${DataGridComponent.name} typed columns under an OnPush ancestor`, () => {
  const rows: unknown[] = [{ id: 1, total: 1234.5, amount: 1234.5, created: '2026-12-05', paid: true, status: 2 }];

  function cells(render: OnPushRender<DataGridComponent>): HTMLElement[] {
    return Array.from(render.element.querySelectorAll<HTMLElement>('lib-data-grid-row .cell'));
  }

  function plain(element: Element | null | undefined): string {
    return element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  }

  beforeEach(() => {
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

    TypedDataset.response = new Subject<TypedResponse>();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideTranslateService(),
        { provide: GridConfigsProvider, useClass: DataGridConfigsProvider },
        { provide: DataGridConfigsProvider, useClass: DataGridConfigsProvider },
        { provide: DataGridDataset, useClass: TypedDataset },
      ],
    });

    TypedDataset.totalTemplate = TestBed.createComponent(TemplateHostComponent).componentInstance.total;

    const translate: TranslateService = TestBed.inject(TranslateService);
    translate.setTranslation('en', { locale: 'en-US', 'Paid-Yes': 'Paid', 'Status-Paid': 'Settled' });
    translate.setTranslation('pt', {
      locale: 'pt-BR',
      'Paid-Yes': 'Pago',
      'Status-Paid': 'Quitado',
      'Grid-Count': '{{ count }} pedidos',
    });
    translate.use('en');
  });

  it('formats typed cells, and a template column still uses its template', async () => {
    const render: OnPushRender<DataGridComponent> = renderUnderOnPush(DataGridComponent);
    await render.fixture.whenStable();

    TypedDataset.response.next(rows);
    TypedDataset.response.complete();
    await render.fixture.whenStable();

    const [, total, amount, created, paid, status, templated] = cells(render);
    expect(plain(total)).toBe('R$1,234.50');
    expect(plain(amount)).toBe('1,234.5');
    expect(plain(created)).toBe('12/05/2026');
    expect(paid.querySelector('i.fa-check')?.getAttribute('aria-hidden')).toBe('true');
    expect(plain(paid.querySelector('.visually-hidden'))).toBe('Paid');
    expect(status.querySelector('lib-badge')?.classList).toContain('intent-success');
    expect(plain(status)).toBe('Settled');
    expect(plain(templated)).toBe('Custom 1234.5');
  });

  it('aligns cells and headers by the column type', async () => {
    const render: OnPushRender<DataGridComponent> = renderUnderOnPush(DataGridComponent);
    await render.fixture.whenStable();

    TypedDataset.response.next(rows);
    TypedDataset.response.complete();
    await render.fixture.whenStable();

    const [id, total, , , paid] = cells(render);
    expect(total.classList).toContain('align-end');
    expect(total.classList).toContain('numeric');
    expect(paid.classList).toContain('align-center');
    expect(id.classList).not.toContain('align-end');
    expect(id.classList).not.toContain('align-center');

    const headers: HTMLElement[] = Array.from(render.element.querySelectorAll<HTMLElement>('.header-cell'));
    expect(headers[1].classList).toContain('align-end');
    expect(headers[4].classList).toContain('align-center');
    expect(headers[0].classList).not.toContain('align-end');
  });

  it('formats again when the application language changes', async () => {
    const render: OnPushRender<DataGridComponent> = renderUnderOnPush(DataGridComponent);
    await render.fixture.whenStable();

    TypedDataset.response.next({ items: rows, totalRows: 1234 });
    TypedDataset.response.complete();
    await render.fixture.whenStable();

    expect(plain(cells(render)[2])).toBe('1,234.5');

    TestBed.inject(TranslateService).use('pt');
    await render.fixture.whenStable();

    const [, total, amount, created, paid, status] = cells(render);
    expect(plain(total)).toBe('R$ 1.234,50');
    expect(plain(amount)).toBe('1.234,5');
    expect(plain(created)).toBe('05/12/2026');
    expect(plain(paid.querySelector('.visually-hidden'))).toBe('Pago');
    expect(plain(status)).toBe('Quitado');
    expect(plain(render.element.querySelector('.footer'))).toBe('1.234 records');
  });

  it('shows the formatted total under the rows when the response carries totalRows', async () => {
    const render: OnPushRender<DataGridComponent> = renderUnderOnPush(DataGridComponent);
    await render.fixture.whenStable();

    expect(render.element.querySelector('.footer')).toBeNull();

    TypedDataset.response.next({ items: rows, totalRows: 1234 });
    TypedDataset.response.complete();
    await render.fixture.whenStable();

    expect(plain(render.element.querySelector('.footer'))).toBe('1,234 records');
  });

  it('fills a translated footer text with the count', async () => {
    TestBed.inject(TranslateService).use('pt');
    const dataset: DataGridDataset = TestBed.inject(DataGridDataset);
    dataset.configs.totalRowsText = 'Grid-Count';

    const render: OnPushRender<DataGridComponent> = renderUnderOnPush(DataGridComponent);
    await render.fixture.whenStable();

    TypedDataset.response.next({ items: rows, totalRows: 1234 });
    TypedDataset.response.complete();
    await render.fixture.whenStable();

    expect(plain(render.element.querySelector('.footer'))).toBe('1.234 pedidos');
  });

  it('shows no total when the response is a plain array', async () => {
    const render: OnPushRender<DataGridComponent> = renderUnderOnPush(DataGridComponent);
    await render.fixture.whenStable();

    TypedDataset.response.next(rows);
    TypedDataset.response.complete();
    await render.fixture.whenStable();

    expect(cells(render).length).toBeGreaterThan(0);
    expect(render.element.querySelector('.footer')).toBeNull();
  });
});
