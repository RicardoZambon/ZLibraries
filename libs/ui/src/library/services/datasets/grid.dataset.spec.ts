import { TestBed } from '@angular/core/testing';
import { computed, Injectable, Signal } from '@angular/core';
import { Observable, of, Subject, throwError } from 'rxjs';
import { GridDataset } from './grid.dataset';
import { GridConfigsProvider } from '../configs-providers/grid-configs.provider';

@Injectable()
class ConcreteGridDataset extends GridDataset {
  public getDataMock: jest.Mock = jest.fn();

  public getData(params?: any): Observable<any[]> {
    return this.getDataMock(params);
  }
}

describe('GridDataset', () => {
  let dataset: ConcreteGridDataset;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ConcreteGridDataset, GridConfigsProvider],
    });

    dataset = TestBed.inject(ConcreteGridDataset);
    dataset.getDataMock.mockReturnValue(
      of([
        { id: 1, name: 'Row 1' },
        { id: 2, name: 'Row 2' },
        { id: 3, name: 'Row 3' },
      ]),
    );
  });

  it('should be created', () => {
    expect(dataset).toBeTruthy();
  });

  describe('initial state', () => {
    it('should not have loaded rows', () => {
      expect(dataset.hasLoadedRows).toBe(false);
    });

    it('should not have been loaded', () => {
      expect(dataset.hasBeenLoaded).toBe(false);
    });

    it('should have undefined loadedRows', () => {
      expect(dataset.loadedRows).toBeUndefined();
    });

    it('should have undefined loadedKeys', () => {
      expect(dataset.loadedKeys).toBeUndefined();
    });
  });

  describe('loadRows', () => {
    it('should load data and populate loadedRows', () => {
      dataset.loadRows();

      expect(dataset.hasLoadedRows).toBe(true);
      expect(dataset.loadedRows!.length).toBe(3);
    });

    it('should set hasBeenLoaded to true after loading', () => {
      dataset.loadRows();

      expect(dataset.hasBeenLoaded).toBe(true);
    });

    it('should emit loadStarted', () => {
      let started = false;
      dataset.loadStarted.subscribe(() => {
        started = true;
      });

      dataset.loadRows();

      expect(started).toBe(true);
    });

    it('should emit loadFinished with true on success', () => {
      let finished: boolean | undefined;
      dataset.loadFinished.subscribe((v: boolean) => {
        finished = v;
      });

      dataset.loadRows();

      expect(finished).toBe(true);
    });

    it('should emit loadFinished with false on error', () => {
      dataset.getDataMock.mockReturnValue(throwError(() => new Error('fail')));
      let finished: boolean | undefined;
      dataset.loadFinished.subscribe((v: boolean) => {
        finished = v;
      });

      dataset.loadRows();

      expect(finished).toBe(false);
    });

    it('should not load if already loading', () => {
      const subject: Subject<any[]> = new Subject();
      dataset.getDataMock.mockReturnValue(subject.asObservable());

      dataset.loadRows();
      dataset.loadRows();

      expect(dataset.getDataMock).toHaveBeenCalledTimes(1);
    });

    it('should assign unique keys to each row', () => {
      dataset.loadRows();

      const keys: string[] = dataset.loadedKeys!;
      const uniqueKeys: Set<string> = new Set(keys);
      expect(uniqueKeys.size).toBe(keys.length);
    });

    it('should set loadedLastRow when fewer rows than block size', () => {
      dataset.loadRows();

      expect(dataset.loadedLastRow).toBe(true);
    });

    it('should handle empty result', () => {
      dataset.getDataMock.mockReturnValue(of([]));

      dataset.loadRows();

      expect(dataset.hasLoadedRows).toBe(false);
      expect(dataset.hasBeenLoaded).toBe(true);
      expect(dataset.loadedRows).toEqual([]);
    });

    it('should handle null result (coerced to empty)', () => {
      dataset.getDataMock.mockReturnValue(of(null));

      dataset.loadRows();

      expect(dataset.hasBeenLoaded).toBe(true);
    });

    it('should pass filters in parameters', () => {
      dataset.setFilters({ status: 'active' });

      expect(dataset.getDataMock).toHaveBeenCalledWith(expect.objectContaining({ filters: { status: 'active' } }));
    });
  });

  describe('addNewRow', () => {
    it('should add a row to existing loaded rows', () => {
      dataset.loadRows();
      const initialCount: number = dataset.loadedRows!.length;

      dataset.addNewRow({ id: 4, name: 'Row 4' });

      expect(dataset.loadedRows!.length).toBe(initialCount + 1);
    });

    it('should work when no rows loaded yet', () => {
      dataset.addNewRow({ id: 1, name: 'First' });

      expect(dataset.hasLoadedRows).toBe(true);
      expect(dataset.loadedRows!.length).toBe(1);
    });
  });

  describe('getRowData', () => {
    it('should return row data by key', () => {
      dataset.loadRows();
      const key: string = dataset.loadedKeys![0];

      const row: any = dataset.getRowData(key);

      expect(row.id).toBe(1);
      expect(row.name).toBe('Row 1');
    });

    it('should return null when no rows loaded', () => {
      expect(dataset.getRowData('nonexistent')).toBeNull();
    });
  });

  describe('getRowID', () => {
    it('should return the compare property value', () => {
      dataset.loadRows();
      const key: string = dataset.loadedKeys![1];

      expect(dataset.getRowID(key)).toBe(2);
    });
  });

  describe('getRowInternalKey', () => {
    it('should return the internal _key field', () => {
      dataset.loadRows();
      const row: any = dataset.loadedRows![0];

      expect(dataset.getRowInternalKey(row)).toBe(dataset.loadedKeys![0]);
    });
  });

  describe('hasRowWithID', () => {
    it('should return true for existing ID', () => {
      dataset.loadRows();

      expect(dataset.hasRowWithID(2)).toBe(true);
    });

    it('should return false for non-existing ID', () => {
      dataset.loadRows();

      expect(dataset.hasRowWithID(999)).toBe(false);
    });

    it('should return false when no rows loaded', () => {
      expect(dataset.hasRowWithID(1)).toBe(false);
    });
  });

  describe('isKeyExists', () => {
    it('should return true for existing key', () => {
      dataset.loadRows();

      expect(dataset.isKeyExists(dataset.loadedKeys![0])).toBe(true);
    });

    it('should return false for non-existing key', () => {
      dataset.loadRows();

      expect(dataset.isKeyExists('fake-key')).toBe(false);
    });
  });

  describe('removeKeys', () => {
    it('should remove rows by keys', () => {
      dataset.loadRows();
      const keyToRemove: string = dataset.loadedKeys![1];

      dataset.removeKeys([keyToRemove]);

      expect(dataset.loadedRows!.length).toBe(2);
      expect(dataset.isKeyExists(keyToRemove)).toBe(false);
    });

    it('should clear focused row if it is removed', () => {
      dataset.loadRows();
      const key: string = dataset.loadedKeys![0];
      dataset.setFocusedRow(key);

      dataset.removeKeys([key]);

      expect((dataset as any).focusedRow).toBeNull();
    });

    it('should do nothing when no rows loaded', () => {
      expect(() => dataset.removeKeys(['key'])).not.toThrow();
    });
  });

  describe('updateRow', () => {
    it('should update an existing row', () => {
      dataset.loadRows();
      const key: string = dataset.loadedKeys![0];

      dataset.updateRow(key, { id: 1, name: 'Updated Row 1' });

      expect(dataset.getRowData(key).name).toBe('Updated Row 1');
    });

    it('should preserve the internal key on updated row', () => {
      dataset.loadRows();
      const key: string = dataset.loadedKeys![0];

      dataset.updateRow(key, { id: 1, name: 'Updated' });

      expect(dataset.getRowInternalKey(dataset.getRowData(key))).toBe(key);
    });

    it('should do nothing when no rows loaded', () => {
      expect(() => dataset.updateRow('key', { id: 1 })).not.toThrow();
    });
  });

  describe('editing rows while more blocks remain', () => {
    const fullBlock = (start: number): { id: number }[] =>
      Array.from({ length: 100 }, (_: unknown, index: number) => ({ id: start + index + 1 }));

    beforeEach(() => {
      dataset.getDataMock.mockReturnValue(of(fullBlock(0)));
      dataset.loadRows();
    });

    it('keeps loading the next block after a row is updated', () => {
      dataset.updateRow(dataset.loadedKeys![0], { id: 1, name: 'Updated' });

      expect(dataset.loadedLastRow).toBe(false);
    });

    it('keeps loading the next block after a row is added', () => {
      dataset.addNewRow({ id: 1000 });

      expect(dataset.loadedLastRow).toBe(false);
    });

    it('asks for the next block one row later after a row the API now holds is added', () => {
      dataset.addNewRow({ id: 1000 });
      dataset.getDataMock.mockClear();

      dataset.loadRows();

      expect(dataset.getDataMock).toHaveBeenCalledWith(expect.objectContaining({ startRow: 101 }));
    });

    it('keeps the next block where it was after a row only the grid holds is added', () => {
      dataset.addNewRow({ id: 1000 }, false);
      dataset.getDataMock.mockClear();

      dataset.loadRows();

      // The API never got the row, so its 101st row is still the next one.
      expect(dataset.getDataMock).toHaveBeenCalledWith(expect.objectContaining({ startRow: 100 }));
    });

    it('asks for the next block from the right row after the API deleted rows', () => {
      dataset.removeKeys(dataset.loadedKeys!.slice(0, 2), true);
      dataset.getDataMock.mockClear();

      dataset.loadRows();

      // The API no longer has the two removed rows, so the 101st row it held is now its 99th.
      expect(dataset.getDataMock).toHaveBeenCalledWith(expect.objectContaining({ startRow: 98 }));
    });

    it('keeps the next block where it was after rows are removed only from the grid', () => {
      dataset.removeKeys(dataset.loadedKeys!.slice(0, 2));
      dataset.getDataMock.mockClear();

      dataset.loadRows();

      expect(dataset.getDataMock).toHaveBeenCalledWith(expect.objectContaining({ startRow: 100 }));
    });

    it('still marks the end when a short block arrives after an edit', () => {
      dataset.updateRow(dataset.loadedKeys![0], { id: 1, name: 'Updated' });
      dataset.getDataMock.mockReturnValue(of([{ id: 101 }]));

      dataset.loadRows();

      expect(dataset.loadedLastRow).toBe(true);
    });
  });

  describe('refresh', () => {
    it('should clear loaded rows and reload', () => {
      dataset.loadRows();
      expect(dataset.hasLoadedRows).toBe(true);

      dataset.getDataMock.mockReturnValue(of([{ id: 10, name: 'New' }]));
      dataset.refresh();

      expect(dataset.loadedRows!.length).toBe(1);
    });

    it('should clear focused row', () => {
      dataset.loadRows();
      dataset.setFocusedRow(dataset.loadedKeys![0]);

      dataset.refresh();

      expect((dataset as any).focusedRow).toBeNull();
    });
  });

  describe('sort and quick search', () => {
    it('sends no sort and no search by default', () => {
      dataset.loadRows();

      const parameters: Record<string, unknown> = dataset.getDataMock.mock.calls[0][0];
      expect('sort' in parameters).toBe(false);
      expect('search' in parameters).toBe(false);
    });

    it('reloads from the first row with the sort it is given', () => {
      dataset.loadRows();
      dataset.getDataMock.mockClear();

      dataset.setSort({ field: 'name', direction: 'desc' });

      expect(dataset.sort).toEqual({ field: 'name', direction: 'desc' });
      expect(dataset.getDataMock).toHaveBeenCalledWith(
        expect.objectContaining({ startRow: 0, sort: { name: 'desc' } }),
      );
    });

    it('only keeps the sort and the search while the grid waits to be loaded', () => {
      dataset.setSort({ field: 'name', direction: 'asc' });
      dataset.setSearch('ana');

      expect(dataset.getDataMock).not.toHaveBeenCalled();

      dataset.loadRows();

      expect(dataset.getDataMock).toHaveBeenCalledWith(
        expect.objectContaining({ sort: { name: 'asc' }, search: 'ana' }),
      );
    });

    it('reloads for a new search after a load failed', () => {
      dataset.getDataMock.mockReturnValueOnce(throwError(() => new Error('down')));
      dataset.loadRows();
      expect(dataset.hasBeenLoaded).toBe(false);
      dataset.getDataMock.mockClear();

      dataset.setSearch('ana');

      expect(dataset.getDataMock).toHaveBeenCalledWith(expect.objectContaining({ search: 'ana' }));
    });

    it('drops the load in flight when the search changes, and shows only the new answer', () => {
      const first: Subject<any[]> = new Subject<any[]>();
      const second: Subject<any[]> = new Subject<any[]>();
      dataset.getDataMock.mockReturnValueOnce(first.asObservable()).mockReturnValueOnce(second.asObservable());
      dataset.loadRows();

      dataset.setSearch('ana');
      first.next([{ id: 1, name: 'Old' }]);
      second.next([{ id: 2, name: 'Ana' }]);

      expect(dataset.getDataMock).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'ana' }));
      expect(dataset.loadedRows!.map((row: any) => row.name)).toEqual(['Ana']);
      expect(dataset.isLoading).toBe(false);
    });

    it('stops sending a sort once it is cleared', () => {
      dataset.loadRows();
      dataset.setSort({ field: 'name', direction: 'asc' });
      dataset.getDataMock.mockClear();

      dataset.setSort(null);

      expect(dataset.sort).toBeNull();
      expect('sort' in dataset.getDataMock.mock.calls[0][0]).toBe(false);
    });

    it('reloads from the first row with the trimmed search text', () => {
      dataset.loadRows();
      dataset.getDataMock.mockClear();

      dataset.setSearch('  ana silva ');

      expect(dataset.search).toBe('ana silva');
      expect(dataset.getDataMock).toHaveBeenCalledWith(expect.objectContaining({ startRow: 0, search: 'ana silva' }));
    });

    it('does not reload for a search that did not change', () => {
      dataset.loadRows();
      dataset.setSearch('ana');
      dataset.getDataMock.mockClear();

      dataset.setSearch(' ana ');

      expect(dataset.getDataMock).not.toHaveBeenCalled();
    });

    it('counts a search that did not change, without notifying the other readers', () => {
      dataset.setSearch('ana');
      let runs = 0;
      const loading: Signal<boolean> = computed(() => {
        runs++;
        return dataset.isLoading;
      });
      loading();
      const requests: number = dataset.searchRequests;

      dataset.setSearch('ana');
      loading();

      expect(dataset.searchRequests).toBe(requests + 1);
      // An application effect that reads the dataset and sets the same search would otherwise loop.
      expect(runs).toBe(1);
    });

    it('stops sending a search that was emptied', () => {
      dataset.loadRows();
      dataset.setSearch('ana');
      dataset.getDataMock.mockClear();

      dataset.setSearch('   ');

      expect('search' in dataset.getDataMock.mock.calls[0][0]).toBe(false);
    });

    it('keeps the sort and the search together with the filters', () => {
      dataset.setSort({ field: 'name', direction: 'asc' });
      dataset.setSearch('ana');
      dataset.getDataMock.mockClear();

      dataset.setFilters({ city: 'Lisbon' });

      expect(dataset.getDataMock).toHaveBeenCalledWith(
        expect.objectContaining({ filters: { city: 'Lisbon' }, sort: { name: 'asc' }, search: 'ana' }),
      );
    });
  });

  describe('setFilters', () => {
    it('should store filters and emit filtersChanged', () => {
      let emittedFilters: any = null;
      dataset.filtersChanged.subscribe((f: any) => {
        emittedFilters = f;
      });

      dataset.setFilters({ type: 'test' });

      expect(dataset.filters).toEqual({ type: 'test' });
      expect(emittedFilters).toEqual({ type: 'test' });
    });

    it('should trigger a refresh', () => {
      dataset.setFilters({ type: 'test' });

      expect(dataset.getDataMock).toHaveBeenCalled();
    });
  });

  describe('setFocusedRow / clearFocusedRow', () => {
    it('should set and clear focused row', () => {
      dataset.loadRows();
      const key: string = dataset.loadedKeys![0];

      dataset.setFocusedRow(key);
      expect((dataset as any).focusedRow).toBe(key);

      dataset.clearFocusedRow();
      expect((dataset as any).focusedRow).toBeNull();
    });
  });

  describe('parentEntityId override', () => {
    it('should trigger refresh when set after rows are loaded', () => {
      dataset.loadRows();
      dataset.getDataMock.mockClear();
      dataset.getDataMock.mockReturnValue(of([]));

      dataset.parentEntityId = 5;

      expect(dataset.getDataMock).toHaveBeenCalled();
    });

    it('should not trigger refresh when set before rows loaded', () => {
      dataset.getDataMock.mockClear();

      dataset.parentEntityId = 5;

      expect(dataset.getDataMock).not.toHaveBeenCalled();
    });

    it('should trigger refresh when re-assigned the same value after rows are loaded', () => {
      dataset.parentEntityId = 5;
      dataset.loadRows();
      dataset.getDataMock.mockClear();
      dataset.getDataMock.mockReturnValue(of([]));

      dataset.parentEntityId = 5;

      expect(dataset.getDataMock).toHaveBeenCalled();
    });
  });
});
