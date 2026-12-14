import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { Observable, Subject } from 'rxjs';
import { OnPushRender, renderUnderOnPush } from '../../../testing';
import { DataGridConfigs, IGridColumn } from '../../models';
import { DataGridConfigsProvider, GridConfigsProvider } from '../../services/configs-providers';
import { DataGridDataset } from '../../services/datasets/data-grid.dataset';
import { DataGridComponent } from './data-grid.component';

/** Typed columns and an actions column; the rows come from a Subject. */
@Injectable()
class CopyDataset extends DataGridDataset {
  public static response: Subject<unknown[]>;
  public static extraConfigs: Partial<DataGridConfigs> = {};

  public override columns: IGridColumn[] = [
    { field: 'name', headerName: 'Name' },
    { field: 'balance', headerName: 'Balance', type: 'currency', currency: 'USD' },
    { field: 'active', headerName: 'Active', type: 'boolean' },
    { field: 'status', headerName: 'Status', type: 'badge', enumValues: { 1: 'Status-Open' } },
    {
      field: '',
      headerName: '',
      type: 'actions',
      actions: [{ icon: 'fa-solid fa-pen', label: 'Edit', handler: (): void => undefined }],
    },
  ];

  constructor() {
    super();
    this.configs = { ...this.configs, ...CopyDataset.extraConfigs };
  }

  public getData(): Observable<unknown[]> {
    return CopyDataset.response.asObservable();
  }
}

const ROWS: unknown[] = [
  { id: 1, name: 'Ada', balance: 1234.5, active: true, status: 1 },
  { id: 2, name: 'Grace', balance: 10, active: false, status: 2 },
  { id: 3, name: 'Linus', balance: 0, active: true, status: 1 },
];

describe(`${DataGridComponent.name} copy, density and small screens`, () => {
  let writeText: jest.Mock;
  let resizeCallbacks: ResizeObserverCallback[];
  const originalClipboard: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

  async function render(configs: Partial<DataGridConfigs> = {}): Promise<OnPushRender<DataGridComponent>> {
    CopyDataset.extraConfigs = configs;
    const rendered: OnPushRender<DataGridComponent> = renderUnderOnPush(DataGridComponent);
    await rendered.fixture.whenStable();
    CopyDataset.response.next(ROWS);
    CopyDataset.response.complete();
    await rendered.fixture.whenStable();
    return rendered;
  }

  function dataset(): DataGridDataset {
    return TestBed.inject(DataGridDataset);
  }

  function rows(rendered: OnPushRender<DataGridComponent>): HTMLElement[] {
    return Array.from(rendered.element.querySelectorAll<HTMLElement>('lib-data-grid-row'));
  }

  function status(rendered: OnPushRender<DataGridComponent>): string {
    return rendered.element.querySelector('[role="status"]')?.textContent?.trim() ?? '';
  }

  async function pressCopy(rendered: OnPushRender<DataGridComponent>, row: HTMLElement): Promise<KeyboardEvent> {
    const event: KeyboardEvent = new KeyboardEvent('keydown', {
      key: 'c',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    row.dispatchEvent(event);
    // Lets the clipboard promise settle, then the status region render.
    await Promise.resolve();
    await rendered.fixture.whenStable();
    return event;
  }

  function mockTextSelection(node: Node | null): void {
    jest.spyOn(document, 'getSelection').mockReturnValue({
      isCollapsed: false,
      toString: (): string => 'Ada',
      anchorNode: node,
      focusNode: node,
    } as unknown as Selection);
  }

  beforeEach(() => {
    resizeCallbacks = [];
    globalThis.ResizeObserver = class {
      constructor(callback: ResizeObserverCallback) {
        resizeCallbacks.push(callback);
      }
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

    writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

    CopyDataset.response = new Subject<unknown[]>();
    CopyDataset.extraConfigs = {};

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideTranslateService(),
        { provide: GridConfigsProvider, useClass: DataGridConfigsProvider },
        { provide: DataGridConfigsProvider, useClass: DataGridConfigsProvider },
        { provide: DataGridDataset, useClass: CopyDataset },
      ],
    });

    const translate: TranslateService = TestBed.inject(TranslateService);
    translate.setTranslation('en', { locale: 'en-US', 'Status-Open': 'Open' });
    translate.use('en');
  });

  afterEach(() => {
    jest.restoreAllMocks();
    if (originalClipboard) {
      Object.defineProperty(navigator, 'clipboard', originalClipboard);
    } else {
      delete (navigator as unknown as Record<string, unknown>)['clipboard'];
    }
  });

  describe('copy', () => {
    it('copies the focused row as tab-separated formatted text, without the actions column', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();

      const event: KeyboardEvent = await pressCopy(rendered, rows(rendered)[0]);

      expect(writeText).toHaveBeenCalledWith('Ada\t$1,234.50\tYes\tOpen');
      expect(event.defaultPrevented).toBe(true);
    });

    it('copies the selected rows of a multi-select grid, one line each, in grid order', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ multiSelect: true });
      const keys: string[] = dataset().loadedKeys!;
      dataset().selectRows([keys[2], keys[0]]);
      await rendered.fixture.whenStable();

      await pressCopy(rendered, rows(rendered)[1]);

      expect(writeText).toHaveBeenCalledWith('Ada\t$1,234.50\tYes\tOpen\nLinus\t$0.00\tYes\tOpen');
    });

    it('copies the focused row of a multi-select grid with nothing selected', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ multiSelect: true });

      await pressCopy(rendered, rows(rendered)[1]);

      expect(writeText).toHaveBeenCalledWith('Grace\t$10.00\tNo\t2');
    });

    it('announces the copied rows in the status region', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ multiSelect: true });

      await pressCopy(rendered, rows(rendered)[0]);
      expect(status(rendered)).toBe('Copied 1 row');

      dataset().selectRows(dataset().loadedKeys!);
      await rendered.fixture.whenStable();
      await pressCopy(rendered, rows(rendered)[0]);
      // The region is emptied first, so the new text is announced even when it repeats.
      await new Promise((resolve: (value: unknown) => void) => setTimeout(resolve, 150));
      await rendered.fixture.whenStable();

      expect(status(rendered)).toBe('Copied 3 rows');
    });

    it('leaves a text selection to the browser', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      mockTextSelection(rows(rendered)[0].firstChild);

      const event: KeyboardEvent = await pressCopy(rendered, rows(rendered)[0]);

      expect(writeText).not.toHaveBeenCalled();
      expect(event.defaultPrevented).toBe(false);
      expect(status(rendered)).toBe('');
    });

    it('does nothing without the Clipboard API', async () => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
      const rendered: OnPushRender<DataGridComponent> = await render();

      const event: KeyboardEvent = await pressCopy(rendered, rows(rendered)[0]);

      expect(event.defaultPrevented).toBe(false);
      expect(status(rendered)).toBe('');
    });
  });

  describe('text selection', () => {
    it('does not select the row on a click that ends with text selected in the grid', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      const cell: HTMLElement = rows(rendered)[0].querySelector<HTMLElement>('[role="gridcell"]')!;
      mockTextSelection(cell.firstChild ?? cell);

      cell.click();
      await rendered.fixture.whenStable();

      expect(rows(rendered)[0].getAttribute('aria-selected')).toBe('false');
      expect(dataset().focusedRowKey).toBeNull();
    });

    it('still selects the row on a plain click', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();

      rows(rendered)[0].querySelector<HTMLElement>('[role="gridcell"]')!.click();
      await rendered.fixture.whenStable();

      expect(rows(rendered)[0].getAttribute('aria-selected')).toBe('true');
    });
  });

  describe('density', () => {
    it('defaults to comfortable rows of 41.6px', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();

      expect(rendered.element.classList).not.toContain('compact');
      expect(rows(rendered)[0].style.height).toBe('41.6px');
    });

    it('gives a compact grid 32px rows, a 32px scroll item and the compact class', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ density: 'compact' });

      expect(rendered.element.classList).toContain('compact');
      expect(rows(rendered)[0].style.height).toBe('32px');
      expect(dataset().effectiveRowHeight).toBe(32);
      const body: HTMLElement = rendered.element.querySelector<HTMLElement>('.body')!;
      expect(body.style.minHeight).toBe(`${3 * 32}px`);
    });

    it('keeps a rowHeight the dataset sets, in a compact grid', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ density: 'compact', rowHeight: 50 });

      expect(rendered.element.classList).toContain('compact');
      expect(rows(rendered)[0].style.height).toBe('50px');
    });
  });

  describe('stripes', () => {
    it('stripes every other row by default', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();

      expect(rendered.element.classList).not.toContain('unstriped');
      expect(rows(rendered).map((row: HTMLElement) => row.classList.contains('striped'))).toEqual([false, true, false]);
    });

    it('marks the grid unstriped when striped is false, and back when it is true again', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();

      rendered.setInput('striped', false);
      await rendered.fixture.whenStable();
      expect(rendered.element.classList).toContain('unstriped');

      rendered.setInput('striped', true);
      await rendered.fixture.whenStable();
      expect(rendered.element.classList).not.toContain('unstriped');
    });
  });

  describe('horizontal scrollbar', () => {
    it('adds the measured scrollbar height to the body while the rows overflow sideways', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      const viewport: HTMLElement = rendered.element.querySelector<HTMLElement>('cdk-virtual-scroll-viewport')!;
      const body: HTMLElement = rendered.element.querySelector<HTMLElement>('.body')!;
      const before: number = parseFloat(body.style.minHeight);

      Object.defineProperties(viewport, {
        scrollWidth: { configurable: true, value: 900 },
        clientWidth: { configurable: true, value: 400 },
        offsetHeight: { configurable: true, value: 140 },
        clientHeight: { configurable: true, value: 125 },
      });
      resizeCallbacks.forEach((callback: ResizeObserverCallback) => callback([], {} as ResizeObserver));
      await rendered.fixture.whenStable();

      expect(parseFloat(body.style.minHeight)).toBeCloseTo(before + 15);
    });

    it('adds nothing while the rows fit', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      const viewport: HTMLElement = rendered.element.querySelector<HTMLElement>('cdk-virtual-scroll-viewport')!;
      const body: HTMLElement = rendered.element.querySelector<HTMLElement>('.body')!;
      const before: string = body.style.minHeight;

      Object.defineProperties(viewport, {
        scrollWidth: { configurable: true, value: 400 },
        clientWidth: { configurable: true, value: 400 },
        offsetHeight: { configurable: true, value: 140 },
        clientHeight: { configurable: true, value: 140 },
      });
      resizeCallbacks.forEach((callback: ResizeObserverCallback) => callback([], {} as ResizeObserver));
      await rendered.fixture.whenStable();

      expect(body.style.minHeight).toBe(before);
    });
  });

  describe('pinFirstColumn', () => {
    it('pins the selection column and the first data column, cells and headings', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ multiSelect: true, pinFirstColumn: true });

      expect(rendered.element.classList).toContain('pin-first-column');
      const cells: HTMLElement[] = Array.from(rows(rendered)[0].querySelectorAll<HTMLElement>('[role="gridcell"]'));
      expect(cells.map((cell: HTMLElement) => cell.classList.contains('pinned'))).toEqual([
        true,
        true,
        false,
        false,
        false,
        false,
      ]);
      const headings: HTMLElement[] = Array.from(
        rendered.element.querySelectorAll<HTMLElement>('[role="columnheader"]'),
      );
      expect(headings.map((heading: HTMLElement) => heading.classList.contains('pinned'))).toEqual([
        true,
        true,
        false,
        false,
        false,
        false,
      ]);
    });

    it('pins the first visible column once the first one is hidden', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ pinFirstColumn: true });

      dataset().setColumnHidden('name', true);
      await rendered.fixture.whenStable();

      const firstCell: HTMLElement = rows(rendered)[0].querySelector<HTMLElement>('[role="gridcell"]')!;
      expect(firstCell.classList).toContain('pinned');
      expect(firstCell.textContent?.trim()).toBe('$1,234.50');
    });

    it('pins nothing by default', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render({ multiSelect: true });

      expect(rendered.element.querySelectorAll('.pinned')).toHaveLength(0);
      expect(rendered.element.classList).not.toContain('pin-first-column');
    });
  });
});
