import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { Observable, of } from 'rxjs';
import { OnPushRender, renderUnderOnPush } from '../../../testing';
import { DataGridConfigs, IGridColumn, IListParameters } from '../../models';
import { DataGridConfigsProvider, GridConfigsProvider } from '../../services/configs-providers';
import { DataGridDataset } from '../../services/datasets/data-grid.dataset';
import { DataGridComponent } from './data-grid.component';

/** A name column, a column that sorts by another field, a column that opts out, and actions. */
@Injectable()
class SortDataset extends DataGridDataset {
  public static extraConfigs: Partial<DataGridConfigs> = {};
  public static getDataMock: jest.Mock;
  /** Replaces the columns below for one test. */
  public static columnsOverride: IGridColumn[] | null = null;

  public override columns: IGridColumn[] = [
    { field: 'name', headerName: 'Name' },
    { field: 'customer.name', headerName: 'Customer', sortField: 'customerName' },
    { field: 'stock', headerName: 'Stock', sortable: false },
    {
      field: '',
      headerName: '',
      type: 'actions',
      actions: [{ icon: 'fa-solid fa-pen', label: 'Edit', handler: (): void => undefined }],
    },
  ];

  constructor() {
    super();
    this.configs = { ...this.configs, ...SortDataset.extraConfigs };
    if (SortDataset.columnsOverride) {
      this.columns = SortDataset.columnsOverride;
    }
  }

  public getData(parameters: IListParameters): Observable<unknown[]> {
    return SortDataset.getDataMock(parameters);
  }
}

const ROWS: unknown[] = [
  { id: 1, name: 'Ada', customer: { name: 'Acme' }, stock: 3 },
  { id: 2, name: 'Grace', customer: { name: 'Globex' }, stock: 0 },
];

/** Waits longer than the quick search's pause, with real timers. */
const afterTypingPauses = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 350));

describe(`${DataGridComponent.name} sorting and quick search`, () => {
  async function render(
    configs: Partial<DataGridConfigs> = {},
    inputs: Record<string, unknown> = {},
  ): Promise<OnPushRender<DataGridComponent>> {
    SortDataset.extraConfigs = configs;
    const rendered: OnPushRender<DataGridComponent> = renderUnderOnPush(DataGridComponent, inputs);
    await rendered.fixture.whenStable();
    return rendered;
  }

  function headers(rendered: OnPushRender<DataGridComponent>): HTMLElement[] {
    return Array.from(rendered.element.querySelectorAll<HTMLElement>('[role="columnheader"]:not(.selection)'));
  }

  function sortButton(rendered: OnPushRender<DataGridComponent>, index: number): HTMLButtonElement | null {
    return headers(rendered)[index].querySelector<HTMLButtonElement>('button.sort-button');
  }

  function lastParameters(): IListParameters {
    const calls: unknown[][] = SortDataset.getDataMock.mock.calls;
    return calls[calls.length - 1][0] as IListParameters;
  }

  function searchBox(rendered: OnPushRender<DataGridComponent>): HTMLInputElement | null {
    return rendered.element.querySelector<HTMLInputElement>('input[type="search"]');
  }

  async function type(rendered: OnPushRender<DataGridComponent>, text: string): Promise<void> {
    const input: HTMLInputElement = searchBox(rendered)!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await rendered.fixture.whenStable();
  }

  beforeEach(() => {
    // jsdom has no ResizeObserver; the grid only needs one to exist.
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

    SortDataset.extraConfigs = {};
    SortDataset.columnsOverride = null;
    SortDataset.getDataMock = jest.fn(() => of(ROWS));

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideTranslateService(),
        { provide: GridConfigsProvider, useClass: DataGridConfigsProvider },
        { provide: DataGridConfigsProvider, useClass: DataGridConfigsProvider },
        { provide: DataGridDataset, useClass: SortDataset },
      ],
    });

    const translate: TranslateService = TestBed.inject(TranslateService);
    translate.setTranslation('en', { locale: 'en-US' });
    translate.use('en');
  });

  describe('sorting', () => {
    it('leaves the headings as text without the sortable setting', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();

      expect(rendered.element.querySelector('button.sort-button')).toBeNull();
      expect(headers(rendered).some((header: HTMLElement) => header.hasAttribute('aria-sort'))).toBe(false);
    });

    it('makes each sortable heading a button, with aria-sort none', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ sortable: true });

      expect(headers(rendered).map((header: HTMLElement) => header.getAttribute('aria-sort'))).toEqual([
        'none',
        'none',
        null,
        null,
      ]);
      expect(sortButton(rendered, 0)?.textContent?.trim()).toBe('Name');
      expect(sortButton(rendered, 2)).toBeNull();
      expect(sortButton(rendered, 3)).toBeNull();
    });

    it('sorts ascending, then descending, then not at all', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ sortable: true });

      sortButton(rendered, 0)!.click();
      await rendered.fixture.whenStable();
      expect(headers(rendered)[0].getAttribute('aria-sort')).toBe('ascending');
      expect(lastParameters()).toEqual(expect.objectContaining({ startRow: 0, sort: { name: 'asc' } }));

      sortButton(rendered, 0)!.click();
      await rendered.fixture.whenStable();
      expect(headers(rendered)[0].getAttribute('aria-sort')).toBe('descending');
      expect(lastParameters().sort).toEqual({ name: 'desc' });

      sortButton(rendered, 0)!.click();
      await rendered.fixture.whenStable();
      expect(headers(rendered)[0].getAttribute('aria-sort')).toBe('none');
      expect('sort' in lastParameters()).toBe(false);
    });

    it('sorts by one column at a time, by its sortField', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ sortable: true });

      sortButton(rendered, 0)!.click();
      await rendered.fixture.whenStable();
      sortButton(rendered, 1)!.click();
      await rendered.fixture.whenStable();

      expect(headers(rendered).map((header: HTMLElement) => header.getAttribute('aria-sort'))).toEqual([
        'none',
        'ascending',
        null,
        null,
      ]);
      expect(lastParameters().sort).toEqual({ customerName: 'asc' });
    });

    it('sorts a dot path by its flattened name when the column sets no sortField', async () => {
      SortDataset.columnsOverride = [{ field: 'customer.city', headerName: 'City' }];
      const rendered: OnPushRender<DataGridComponent> = await render({ sortable: true });

      sortButton(rendered, 0)!.click();
      await rendered.fixture.whenStable();

      expect(lastParameters().sort).toEqual({ customerCity: 'asc' });
    });

    it('does not sort while the grid is disabled', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ sortable: true }, { disabled: true });
      const calls: number = SortDataset.getDataMock.mock.calls.length;

      sortButton(rendered, 0)!.click();
      await rendered.fixture.whenStable();

      expect(sortButton(rendered, 0)!.disabled).toBe(true);
      expect(SortDataset.getDataMock.mock.calls.length).toBe(calls);
    });
  });

  describe('quick search', () => {
    it('shows no search box without the quickSearch setting', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();

      expect(searchBox(rendered)).toBeNull();
    });

    it('shows a named search box in a search landmark', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ quickSearch: true });

      expect(searchBox(rendered)?.getAttribute('aria-label')).toBe('Search');
      expect(searchBox(rendered)?.closest('[role="search"]')).not.toBeNull();
    });

    it('takes its name from quickSearchText', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({
        quickSearch: true,
        quickSearchText: 'Search orders',
      });

      expect(searchBox(rendered)?.getAttribute('aria-label')).toBe('Search orders');
    });

    it('reloads once with the text after typing pauses', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ quickSearch: true });
      const calls: number = SortDataset.getDataMock.mock.calls.length;

      await type(rendered, 'a');
      await type(rendered, 'ad');
      await type(rendered, 'ada ');
      expect(SortDataset.getDataMock.mock.calls.length).toBe(calls);

      await afterTypingPauses();
      await rendered.fixture.whenStable();

      expect(SortDataset.getDataMock.mock.calls.length).toBe(calls + 1);
      expect(lastParameters()).toEqual(expect.objectContaining({ startRow: 0, search: 'ada' }));
    });

    it('keeps the text as typed in the box, spaces included, while it sends it trimmed', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ quickSearch: true });

      await type(rendered, 'joao ');
      await afterTypingPauses();
      await rendered.fixture.whenStable();

      expect(lastParameters().search).toBe('joao');
      expect(searchBox(rendered)!.value).toBe('joao ');
    });

    it('follows a search the application sets from code', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ quickSearch: true });
      await type(rendered, 'ada');
      await afterTypingPauses();
      await rendered.fixture.whenStable();

      TestBed.inject(DataGridDataset).setSearch('');
      await rendered.fixture.whenStable();

      expect(searchBox(rendered)!.value).toBe('');
      expect('search' in lastParameters()).toBe(false);
    });

    it('drops text still waiting to be searched when the application clears the search', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ quickSearch: true });
      await type(rendered, 'ada');
      const calls: number = SortDataset.getDataMock.mock.calls.length;

      // The search is still empty, so this clear changes nothing in the dataset.
      TestBed.inject(DataGridDataset).setSearch('');
      await rendered.fixture.whenStable();
      await afterTypingPauses();
      await rendered.fixture.whenStable();

      expect(searchBox(rendered)!.value).toBe('');
      expect(SortDataset.getDataMock.mock.calls.length).toBe(calls);
    });

    it('keeps typed text when the dataset changes for another reason', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ quickSearch: true });
      await type(rendered, 'ada');
      const dataset: DataGridDataset = TestBed.inject(DataGridDataset);

      dataset.setSort({ field: 'name', direction: 'asc' });
      dataset.refresh();
      await rendered.fixture.whenStable();

      expect(searchBox(rendered)!.value).toBe('ada');
    });

    it('searches at once on Enter', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ quickSearch: true });

      await type(rendered, 'ada');
      searchBox(rendered)!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await rendered.fixture.whenStable();

      expect(lastParameters().search).toBe('ada');
    });

    it('does not search on the Enter that ends a composed word', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ quickSearch: true });
      await type(rendered, 'ada');
      const calls: number = SortDataset.getDataMock.mock.calls.length;

      // Chrome sets isComposing; Safari may only report the IME key code, 229.
      searchBox(rendered)!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }),
      );
      searchBox(rendered)!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true }));
      await rendered.fixture.whenStable();

      expect(SortDataset.getDataMock.mock.calls.length).toBe(calls);
    });

    it('does not search while the grid is disabled', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ quickSearch: true });
      await type(rendered, 'ada');
      rendered.setInput('disabled', true);
      await rendered.fixture.whenStable();
      const calls: number = SortDataset.getDataMock.mock.calls.length;

      await afterTypingPauses();
      await rendered.fixture.whenStable();

      expect(SortDataset.getDataMock.mock.calls.length).toBe(calls);
    });

    it('names its search landmark after the grid', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ quickSearch: true, gridLabel: 'Orders' });

      expect(rendered.element.querySelector('[role="search"]')?.getAttribute('aria-label')).toBe('Orders');
    });

    it('sends the search and the sort together', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ quickSearch: true, sortable: true });

      sortButton(rendered, 0)!.click();
      await rendered.fixture.whenStable();
      await type(rendered, 'grace');
      await afterTypingPauses();
      await rendered.fixture.whenStable();

      expect(lastParameters()).toEqual(expect.objectContaining({ search: 'grace', sort: { name: 'asc' } }));
    });
  });
});
