import { OverlayContainer } from '@angular/cdk/overlay';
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

const STORAGE_KEY = 'zambon-dev.grid.customers';

/** A grid with a chooser, resizable columns and an actions column; the rows come from a Subject. */
@Injectable()
class SettingsDataset extends DataGridDataset {
  public static response: Subject<unknown[]>;
  public static extraConfigs: Partial<DataGridConfigs> = {};

  public override columns: IGridColumn[] = [
    { field: 'name', headerName: 'Name', size: 'minmax(8rem,1fr)', hideable: false },
    { field: 'city', headerName: 'City', size: '10rem' },
    { field: 'phone', headerName: 'Phone', size: '9rem' },
    { field: 'notes', headerName: 'Notes', hidden: true },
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
      ...SettingsDataset.extraConfigs,
    };
  }

  public getData(): Observable<unknown[]> {
    return SettingsDataset.response.asObservable();
  }
}

describe(`${DataGridComponent.name} column settings`, () => {
  let overlayElement: HTMLElement;

  async function render(): Promise<OnPushRender<DataGridComponent>> {
    const rendered: OnPushRender<DataGridComponent> = renderUnderOnPush(DataGridComponent);
    await rendered.fixture.whenStable();
    SettingsDataset.response.next([
      { id: 1, name: 'Ada', city: 'London', phone: '1', notes: 'n1' },
      { id: 2, name: 'Grace', city: 'Arlington', phone: '2', notes: 'n2' },
    ]);
    SettingsDataset.response.complete();
    await rendered.fixture.whenStable();
    return rendered;
  }

  function dataset(): DataGridDataset {
    return TestBed.inject(DataGridDataset);
  }

  function headers(rendered: OnPushRender<DataGridComponent>): string[] {
    return Array.from(rendered.element.querySelectorAll<HTMLElement>('[role="columnheader"]')).map(
      (cell: HTMLElement) => cell.textContent?.trim() ?? '',
    );
  }

  function firstRowCells(rendered: OnPushRender<DataGridComponent>): string[] {
    const row: HTMLElement | null = rendered.element.querySelector('lib-data-grid-row');
    return Array.from(row?.querySelectorAll<HTMLElement>('[role="gridcell"]') ?? []).map(
      (cell: HTMLElement) => cell.textContent?.trim() ?? '',
    );
  }

  function chooserButton(rendered: OnPushRender<DataGridComponent>): HTMLButtonElement {
    return rendered.element.querySelector<HTMLButtonElement>('.column-chooser-button')!;
  }

  function chooserOption(name: string): HTMLInputElement {
    const label: HTMLLabelElement | undefined = Array.from(
      overlayElement.querySelectorAll<HTMLLabelElement>('.column-chooser-option'),
    ).find((option: HTMLLabelElement) => option.textContent?.trim() === name);
    return label!.querySelector('input')!;
  }

  function separator(rendered: OnPushRender<DataGridComponent>, column: string): HTMLElement {
    const cell: HTMLElement | undefined = Array.from(
      rendered.element.querySelectorAll<HTMLElement>('[role="columnheader"]'),
    ).find((header: HTMLElement) => header.textContent?.trim() === column);
    return cell!.querySelector<HTMLElement>('[role="separator"]')!;
  }

  async function openChooser(rendered: OnPushRender<DataGridComponent>): Promise<void> {
    chooserButton(rendered).click();
    await rendered.fixture.whenStable();
  }

  async function toggle(rendered: OnPushRender<DataGridComponent>, name: string): Promise<void> {
    chooserOption(name).click();
    await rendered.fixture.whenStable();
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

    localStorage.clear();
    SettingsDataset.response = new Subject<unknown[]>();
    SettingsDataset.extraConfigs = {};

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideTranslateService(),
        { provide: GridConfigsProvider, useClass: DataGridConfigsProvider },
        { provide: DataGridConfigsProvider, useClass: DataGridConfigsProvider },
        { provide: DataGridDataset, useClass: SettingsDataset },
      ],
    });

    overlayElement = TestBed.inject(OverlayContainer).getContainerElement();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('hiding and showing', () => {
    it('starts with a column that says hidden left out of the header, the rows and the template', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();

      expect(headers(rendered)).toEqual(['Name', 'City', 'Phone', 'Actions']);
      expect(firstRowCells(rendered)).toEqual(['Ada', 'London', '1', '']);
      expect(dataset().columnsSize).toBe('minmax(8rem,1fr) 10rem 9rem min-content');
    });

    it('lists only the hideable columns, each ticked when it shows', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      await openChooser(rendered);

      const names: string[] = Array.from(overlayElement.querySelectorAll('.column-chooser-option')).map(
        (option: Element) => option.textContent?.trim() ?? '',
      );
      expect(names).toEqual(['City', 'Phone', 'Notes']);
      expect(chooserOption('City').checked).toBe(true);
      expect(chooserOption('Notes').checked).toBe(false);
    });

    it('hides a column from the header, the rows and the template when its box is cleared', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      await openChooser(rendered);

      await toggle(rendered, 'City');

      expect(headers(rendered)).toEqual(['Name', 'Phone', 'Actions']);
      expect(firstRowCells(rendered)).toEqual(['Ada', '1', '']);
      expect(dataset().columnsSize).toBe('minmax(8rem,1fr) 9rem min-content');
      expect(chooserOption('City').checked).toBe(false);
    });

    it('shows a hidden column again when its box is ticked', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      await openChooser(rendered);

      await toggle(rendered, 'Notes');

      expect(headers(rendered)).toEqual(['Name', 'City', 'Phone', 'Notes', 'Actions']);
      expect(firstRowCells(rendered)).toEqual(['Ada', 'London', '1', 'n1', '']);
      expect(dataset().columnsSize).toBe('minmax(8rem,1fr) 10rem 9rem minmax(0,1fr) min-content');
    });

    it('does not let the last visible data column be hidden', async () => {
      // Every data column hideable: the name is the one that would be left.
      dataset().columns[0].hideable = true;
      const rendered: OnPushRender<DataGridComponent> = await render();
      await openChooser(rendered);

      await toggle(rendered, 'City');
      await toggle(rendered, 'Phone');

      expect(chooserOption('Name').disabled).toBe(true);
      expect(chooserOption('Notes').disabled).toBe(false);

      dataset().setColumnHidden('name', true);
      await rendered.fixture.whenStable();
      expect(headers(rendered)).toEqual(['Name', 'Actions']);
    });

    it('resets every column and width', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      dataset().setColumnWidth('city', 200);
      await openChooser(rendered);
      await toggle(rendered, 'Phone');
      await toggle(rendered, 'Notes');

      overlayElement.querySelector<HTMLButtonElement>('.column-chooser-reset')!.click();
      await rendered.fixture.whenStable();

      expect(headers(rendered)).toEqual(['Name', 'City', 'Phone', 'Actions']);
      expect(dataset().columnsSize).toBe('minmax(8rem,1fr) 10rem 9rem min-content');
      expect(chooserOption('Phone').checked).toBe(true);
      expect(chooserOption('Notes').checked).toBe(false);
    });
  });

  describe('the chooser popover', () => {
    it('names its button and itself, and says whether it is open', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      const button: HTMLButtonElement = chooserButton(rendered);

      expect(button.getAttribute('aria-label')).toBe('Choose columns');
      expect(button.getAttribute('aria-haspopup')).toBe('dialog');
      expect(button.getAttribute('aria-expanded')).toBe('false');

      await openChooser(rendered);

      const dialog: HTMLElement = overlayElement.querySelector<HTMLElement>('[role="dialog"]')!;
      expect(dialog.getAttribute('aria-label')).toBe('Choose columns');
      expect(button.getAttribute('aria-expanded')).toBe('true');
      expect(button.getAttribute('aria-controls')).toBe(dialog.id);
      expect(overlayElement.querySelector('.column-chooser-reset')?.textContent?.trim()).toBe('Reset columns');
    });

    it('moves the focus into the popover when it opens', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      await openChooser(rendered);

      expect(document.activeElement).toBe(chooserOption('City'));
    });

    it('closes on Escape and gives the focus back to the button', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      await openChooser(rendered);

      const escape: KeyboardEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      chooserOption('City').dispatchEvent(escape);
      await rendered.fixture.whenStable();

      expect(overlayElement.querySelector('[role="dialog"]')).toBeNull();
      expect(escape.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(chooserButton(rendered));
      expect(chooserButton(rendered).getAttribute('aria-expanded')).toBe('false');
    });

    it('closes on a click outside and gives the focus back to the button', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      await openChooser(rendered);

      overlayElement.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
      await rendered.fixture.whenStable();

      expect(overlayElement.querySelector('[role="dialog"]')).toBeNull();
      expect(document.activeElement).toBe(chooserButton(rendered));
    });

    it('closes when its button is clicked again', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      await openChooser(rendered);
      await openChooser(rendered);

      expect(overlayElement.querySelector('[role="dialog"]')).toBeNull();
    });

    it('is not offered unless the configs ask for it', async () => {
      SettingsDataset.extraConfigs = { columnChooser: false };
      const rendered: OnPushRender<DataGridComponent> = await render();

      expect(chooserButton(rendered)).toBeNull();
    });
  });

  describe('resizing', () => {
    it('gives each data column a named separator, and the actions column none', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      const handle: HTMLElement = separator(rendered, 'City');

      expect(handle.getAttribute('aria-orientation')).toBe('vertical');
      expect(handle.getAttribute('aria-label')).toBe('Resize City');
      expect(handle.getAttribute('aria-valuemin')).toBe('48');
      expect(handle.getAttribute('tabindex')).toBe('0');
      expect(rendered.element.querySelectorAll('[role="separator"]')).toHaveLength(3);
    });

    it('takes the handle name from a translation key, with the column filled in', async () => {
      SettingsDataset.extraConfigs = { resizeColumnText: 'Grid-ResizeColumn' };
      const translate: TranslateService = TestBed.inject(TranslateService);
      translate.setTranslation('pt', { 'Grid-ResizeColumn': 'Redimensionar {{ column }}', City: 'Cidade' });
      translate.use('pt');

      const rendered: OnPushRender<DataGridComponent> = await render();

      expect(rendered.element.querySelector('[role="separator"][aria-label="Redimensionar Cidade"]')).not.toBeNull();
    });

    it('has no handles unless the configs ask for them', async () => {
      SettingsDataset.extraConfigs = { resizableColumns: false };
      const rendered: OnPushRender<DataGridComponent> = await render();

      expect(rendered.element.querySelector('[role="separator"]')).toBeNull();
    });

    it('widens and narrows a column by 16px with the arrow keys, not below the minimum', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      // A cell between two others is 16px narrower than its track: the row's gap.
      dataset().columns[1].realSize = 128;

      separator(rendered, 'City').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await rendered.fixture.whenStable();

      expect(dataset().getColumnWidth('city')).toBe(160);
      expect(dataset().columnsSize).toBe('minmax(8rem,1fr) 160px 9rem min-content');
      expect(separator(rendered, 'City').getAttribute('aria-valuenow')).toBe('160');

      for (let i = 0; i < 10; i++) {
        separator(rendered, 'City').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      }
      await rendered.fixture.whenStable();

      expect(dataset().getColumnWidth('city')).toBe(48);
      expect(separator(rendered, 'City').getAttribute('aria-valuenow')).toBe('48');
    });

    it('follows a pointer drag and saves the width when it ends', async () => {
      SettingsDataset.extraConfigs = { columnsStateKey: 'customers' };
      const rendered: OnPushRender<DataGridComponent> = await render();
      dataset().columns[2].realSize = 128;

      separator(rendered, 'Phone').dispatchEvent(
        new MouseEvent('pointerdown', { clientX: 300, button: 0, bubbles: true, cancelable: true }),
      );
      document.dispatchEvent(new MouseEvent('pointermove', { clientX: 380 }));
      await rendered.fixture.whenStable();

      expect(dataset().getColumnWidth('phone')).toBe(224);
      expect(dataset().columnsSize).toBe('minmax(8rem,1fr) 10rem 224px min-content');
      expect(separator(rendered, 'Phone').getAttribute('aria-valuenow')).toBe('224');
      // Nothing is saved while the drag is still going on.
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();

      document.dispatchEvent(new MouseEvent('pointermove', { clientX: 150 }));
      document.dispatchEvent(new MouseEvent('pointerup', { clientX: 200 }));
      await rendered.fixture.whenStable();

      expect(dataset().getColumnWidth('phone')).toBe(48);
      expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual({ hidden: ['notes'], widths: { phone: 48 } });

      // The drag has ended: a later move changes nothing.
      document.dispatchEvent(new MouseEvent('pointermove', { clientX: 500 }));
      expect(dataset().getColumnWidth('phone')).toBe(48);
    });

    it('sizes a resized heading from the measured cell, or from the width until it is measured', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      dataset().setColumnWidth('city', 200);
      await rendered.fixture.whenStable();

      expect(separator(rendered, 'City').parentElement!.style.width).toBe('200px');

      // The first row measures the cell: the track less the row's gap.
      dataset().columns[1].realSize = 184;
      dataset().setColumnWidth('phone', 150);
      await rendered.fixture.whenStable();

      expect(separator(rendered, 'City').parentElement!.style.width).toBe('184px');
      expect(dataset().columnsSize).toBe('minmax(8rem,1fr) 200px 150px min-content');
    });

    it('gives a column its declared size back on a double click on its handle', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      dataset().setColumnWidth('city', 240);
      await rendered.fixture.whenStable();

      separator(rendered, 'City').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      await rendered.fixture.whenStable();

      expect(dataset().getColumnWidth('city')).toBeUndefined();
      expect(dataset().columnsSize).toBe('minmax(8rem,1fr) 10rem 9rem min-content');
    });
  });

  describe('persistence', () => {
    beforeEach(() => {
      SettingsDataset.extraConfigs = { columnsStateKey: 'customers' };
    });

    it('saves the hidden columns and widths under the key', async () => {
      const rendered: OnPushRender<DataGridComponent> = await render();
      await openChooser(rendered);
      await toggle(rendered, 'City');
      dataset().setColumnWidth('phone', 150);

      expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual({
        hidden: ['city', 'notes'],
        widths: { phone: 150 },
      });
    });

    it('restores the saved state when the grid starts', async () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ hidden: ['phone'], widths: { city: 220 } }));

      const rendered: OnPushRender<DataGridComponent> = await render();

      expect(headers(rendered)).toEqual(['Name', 'City', 'Notes', 'Actions']);
      expect(dataset().columnsSize).toBe('minmax(8rem,1fr) 220px minmax(0,1fr) min-content');
    });

    it('ignores fields no column has, columns that cannot hide and widths that are not numbers', async () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ hidden: ['gone', 'name', 'city'], widths: { gone: 100, phone: 'wide', city: 10 } }),
      );

      const rendered: OnPushRender<DataGridComponent> = await render();

      expect(headers(rendered)).toEqual(['Name', 'Phone', 'Notes', 'Actions']);
      // Too narrow a width comes back as the minimum.
      expect(dataset().columnsSize).toBe('minmax(8rem,1fr) 9rem minmax(0,1fr) min-content');
      expect(dataset().getColumnWidth('phone')).toBeUndefined();
      expect(dataset().getColumnWidth('gone')).toBeUndefined();
    });

    it('ignores a saved state that does not parse', async () => {
      localStorage.setItem(STORAGE_KEY, '{not json');

      const rendered: OnPushRender<DataGridComponent> = await render();

      expect(headers(rendered)).toEqual(['Name', 'City', 'Phone', 'Actions']);
      expect(dataset().columnsSize).toBe('minmax(8rem,1fr) 10rem 9rem min-content');
    });

    it('clears the saved state on reset', async () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ hidden: ['phone'], widths: { city: 220 } }));
      const rendered: OnPushRender<DataGridComponent> = await render();
      await openChooser(rendered);

      overlayElement.querySelector<HTMLButtonElement>('.column-chooser-reset')!.click();
      await rendered.fixture.whenStable();

      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
      expect(headers(rendered)).toEqual(['Name', 'City', 'Phone', 'Actions']);
    });

    it('saves nothing without a key', async () => {
      SettingsDataset.extraConfigs = {};
      const rendered: OnPushRender<DataGridComponent> = await render();
      await openChooser(rendered);
      await toggle(rendered, 'City');

      expect(localStorage.length).toBe(0);
    });
  });
});
