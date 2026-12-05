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

/** A multi-select grid with an actions column, fed through a Subject after the first paint. */
@Injectable()
class InteractionDataset extends DataGridDataset {
  public static response: Subject<unknown[]>;
  public static edit: jest.Mock;
  public static remove: jest.Mock;

  public override columns: IGridColumn[] = [
    { field: 'name', headerName: 'Name', size: '1fr' },
    {
      field: '',
      headerName: '',
      type: 'actions',
      actions: [
        { icon: 'fa-solid fa-pen', label: 'Edit', handler: InteractionDataset.edit },
        {
          icon: 'fa-solid fa-trash',
          label: 'Delete',
          intent: 'danger',
          handler: InteractionDataset.remove,
          visible: (row: { locked?: boolean }): boolean => !row.locked,
          disabled: (row: { archived?: boolean }): boolean => row.archived === true,
        },
      ],
    },
  ];

  constructor() {
    super();
    this.configs = { ...this.configs, multiSelect: true, selectOnClick: false };
  }

  public getData(): Observable<unknown[]> {
    return InteractionDataset.response.asObservable();
  }
}

/**
 * Row interaction: a double click activates a row, the header checkbox selects every loaded row,
 * and an actions column runs its handlers without touching the selection. Everything is checked
 * on the DOM, after rows that arrived after the first paint.
 */
describe(`${DataGridComponent.name} row interaction under an OnPush ancestor`, () => {
  const rows: unknown[] = [
    { id: 1, name: 'Ada' },
    { id: 2, name: 'Grace', archived: true },
    { id: 3, name: 'Linus', locked: true },
  ];

  async function renderLoaded(inputs: Record<string, unknown> = {}): Promise<OnPushRender<DataGridComponent>> {
    const render: OnPushRender<DataGridComponent> = renderUnderOnPush(DataGridComponent, inputs);
    await render.fixture.whenStable();

    InteractionDataset.response.next(rows);
    InteractionDataset.response.complete();
    await render.fixture.whenStable();

    return render;
  }

  function gridRows(render: OnPushRender<DataGridComponent>): HTMLElement[] {
    return Array.from(render.element.querySelectorAll<HTMLElement>('lib-data-grid-row'));
  }

  function selectAll(render: OnPushRender<DataGridComponent>): HTMLInputElement {
    return render.element.querySelector<HTMLInputElement>('.header-cell.selection input[type="checkbox"]')!;
  }

  function rowCheckboxes(render: OnPushRender<DataGridComponent>): HTMLInputElement[] {
    return gridRows(render).map((row: HTMLElement) => row.querySelector<HTMLInputElement>('input[type="checkbox"]')!);
  }

  function actionButtons(row: HTMLElement): HTMLButtonElement[] {
    return Array.from(row.querySelectorAll<HTMLButtonElement>('button.row-action'));
  }

  function labels(elements: Element[]): (string | null)[] {
    return elements.map((element: Element) => element.getAttribute('aria-label'));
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

    InteractionDataset.response = new Subject<unknown[]>();
    InteractionDataset.edit = jest.fn();
    InteractionDataset.remove = jest.fn();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideTranslateService(),
        { provide: GridConfigsProvider, useClass: DataGridConfigsProvider },
        { provide: DataGridConfigsProvider, useClass: DataGridConfigsProvider },
        { provide: DataGridDataset, useClass: InteractionDataset },
      ],
    });
  });

  describe('double click', () => {
    it('emits rowActivated with the row data', async () => {
      const dataset: DataGridDataset = TestBed.inject(DataGridDataset);
      const activated: unknown[] = [];
      dataset.rowActivated.subscribe((rowData: unknown) => activated.push(rowData));
      const render: OnPushRender<DataGridComponent> = await renderLoaded();

      gridRows(render)[1].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));

      expect(activated).toEqual([rows[1]]);
    });

    it('emits nothing while the grid is disabled', async () => {
      const dataset: DataGridDataset = TestBed.inject(DataGridDataset);
      const activated: unknown[] = [];
      dataset.rowActivated.subscribe((rowData: unknown) => activated.push(rowData));
      const render: OnPushRender<DataGridComponent> = await renderLoaded({ disabled: true });

      gridRows(render)[1].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));

      expect(activated).toEqual([]);
    });

    it('emits nothing for a double click on the selection checkbox, which undoes a tick', async () => {
      const dataset: DataGridDataset = TestBed.inject(DataGridDataset);
      const activated: unknown[] = [];
      dataset.rowActivated.subscribe((rowData: unknown) => activated.push(rowData));
      const render: OnPushRender<DataGridComponent> = await renderLoaded();

      const checkbox: HTMLInputElement = gridRows(render)[1].querySelector<HTMLInputElement>('input[type="checkbox"]')!;
      checkbox.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));

      expect(activated).toEqual([]);
    });
  });

  describe('select all', () => {
    it('follows the selection: unchecked, indeterminate, then checked', async () => {
      const dataset: DataGridDataset = TestBed.inject(DataGridDataset);
      const render: OnPushRender<DataGridComponent> = await renderLoaded();

      expect(selectAll(render).checked).toBe(false);
      expect(selectAll(render).indeterminate).toBe(false);

      dataset.selectRow(dataset.loadedKeys![0]);
      await render.fixture.whenStable();

      expect(selectAll(render).checked).toBe(false);
      expect(selectAll(render).indeterminate).toBe(true);

      dataset.selectRows(dataset.loadedKeys!);
      await render.fixture.whenStable();

      expect(selectAll(render).checked).toBe(true);
      expect(selectAll(render).indeterminate).toBe(false);
    });

    it('selects every loaded row, then clears them, announcing each change', async () => {
      const dataset: DataGridDataset = TestBed.inject(DataGridDataset);
      const changes: { [id: string]: { selected: boolean } }[] = [];
      dataset.selectedRowsChanged.subscribe((change: { [id: string]: { selected: boolean } }) => changes.push(change));
      const render: OnPushRender<DataGridComponent> = await renderLoaded();

      selectAll(render).click();
      await render.fixture.whenStable();

      expect(dataset.selectedRowKeys).toEqual(dataset.loadedKeys);
      expect(rowCheckboxes(render).map((box: HTMLInputElement) => box.checked)).toEqual([true, true, true]);
      expect(selectAll(render).checked).toBe(true);
      expect(Object.values(changes[0]).every((change: { selected: boolean }) => change.selected)).toBe(true);

      selectAll(render).click();
      await render.fixture.whenStable();

      expect(dataset.selectedRowKeys).toEqual([]);
      expect(rowCheckboxes(render).map((box: HTMLInputElement) => box.checked)).toEqual([false, false, false]);
      expect(selectAll(render).checked).toBe(false);
      expect(Object.values(changes[1]).every((change: { selected: boolean }) => !change.selected)).toBe(true);
    });

    it('selects the rest when some rows are selected', async () => {
      const dataset: DataGridDataset = TestBed.inject(DataGridDataset);
      const render: OnPushRender<DataGridComponent> = await renderLoaded();
      dataset.selectRow(dataset.loadedKeys![1]);
      await render.fixture.whenStable();

      selectAll(render).click();
      await render.fixture.whenStable();

      expect(dataset.selectedRowKeys.length).toBe(3);
      expect(selectAll(render).checked).toBe(true);
      expect(selectAll(render).indeterminate).toBe(false);
    });

    it('is disabled while the grid is disabled', async () => {
      const render: OnPushRender<DataGridComponent> = await renderLoaded({ disabled: true });

      expect(selectAll(render).disabled).toBe(true);
    });
  });

  describe('accessible names', () => {
    it('names the select-all and row checkboxes with the library defaults', async () => {
      const render: OnPushRender<DataGridComponent> = await renderLoaded();

      expect(selectAll(render).getAttribute('aria-label')).toBe('Select all rows');
      expect(labels(rowCheckboxes(render))).toEqual(['Select row', 'Select row', 'Select row']);
    });

    it('translates the texts the configs give', async () => {
      const translate: TranslateService = TestBed.inject(TranslateService);
      translate.setTranslation('pt', {
        'Grid-SelectAll': 'Selecionar todas as linhas',
        'Grid-SelectRow': 'Selecionar linha',
      });
      translate.use('pt');
      const dataset: DataGridDataset = TestBed.inject(DataGridDataset);
      dataset.configs.selectAllText = 'Grid-SelectAll';
      dataset.configs.selectRowText = 'Grid-SelectRow';

      const render: OnPushRender<DataGridComponent> = await renderLoaded();

      expect(selectAll(render).getAttribute('aria-label')).toBe('Selecionar todas as linhas');
      expect(rowCheckboxes(render)[0].getAttribute('aria-label')).toBe('Selecionar linha');
    });
  });

  describe('row actions', () => {
    it('renders a named icon button per visible action, at the end of the row', async () => {
      const render: OnPushRender<DataGridComponent> = await renderLoaded();
      const [ada, , linus] = gridRows(render);

      const buttons: HTMLButtonElement[] = actionButtons(ada);
      expect(labels(buttons)).toEqual(['Edit', 'Delete']);
      expect(buttons.map((button: HTMLButtonElement) => button.type)).toEqual(['button', 'button']);
      expect(buttons[0].querySelector('i')?.classList).toContain('fa-pen');
      expect(buttons[0].querySelector('i')?.getAttribute('aria-hidden')).toBe('true');
      expect(buttons[1].classList).toContain('danger');
      expect(buttons[0].closest('.cell')?.classList).toContain('align-end');

      // Linus is locked, so the delete action does not show in his row.
      expect(labels(actionButtons(linus))).toEqual(['Edit']);
    });

    it('calls the handler with the row, without focusing, selecting or activating the row', async () => {
      const dataset: DataGridDataset = TestBed.inject(DataGridDataset);
      const activated: unknown[] = [];
      dataset.rowActivated.subscribe((rowData: unknown) => activated.push(rowData));
      const render: OnPushRender<DataGridComponent> = await renderLoaded();
      const ada: HTMLElement = gridRows(render)[0];

      actionButtons(ada)[0].click();
      actionButtons(ada)[0].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      await render.fixture.whenStable();

      expect(InteractionDataset.edit).toHaveBeenCalledWith(rows[0]);
      expect(dataset.focusedRowKey).toBeNull();
      expect(dataset.selectedRowKeys).toEqual([]);
      expect(ada.classList).not.toContain('selected');
      expect(activated).toEqual([]);
    });

    it('disables an action its disabled callback rules out for the row', async () => {
      const render: OnPushRender<DataGridComponent> = await renderLoaded();
      const [ada, grace] = gridRows(render);

      expect(actionButtons(ada)[1].disabled).toBe(false);
      expect(actionButtons(grace)[1].disabled).toBe(true);

      actionButtons(grace)[1].click();
      expect(InteractionDataset.remove).not.toHaveBeenCalled();
    });

    it('disables every action while the grid is disabled', async () => {
      const render: OnPushRender<DataGridComponent> = await renderLoaded({ disabled: true });

      const buttons: HTMLButtonElement[] = gridRows(render).flatMap(actionButtons);
      expect(buttons.length).toBeGreaterThan(0);
      expect(buttons.every((button: HTMLButtonElement) => button.disabled)).toBe(true);
    });
  });
});
