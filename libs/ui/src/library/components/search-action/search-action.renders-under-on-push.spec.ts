import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { OnPushRender, renderUnderOnPush } from '../../../testing';
import { SearchActionComponent } from './search-action.component';
import { SearchActionGroup, SearchActionQuery } from './search-action.models';

/**
 * The results arrive long after the field painted: the app answers `queryChange` from a request,
 * and the debounce itself ends in a timer. Both must reach the DOM beneath a clean OnPush ancestor,
 * with nothing forcing a pass. The answer is pushed through a Subject the spec controls, so it
 * lands after the first paint.
 */
describe(`${SearchActionComponent.name} under an OnPush ancestor`, () => {
  let render: OnPushRender<SearchActionComponent>;
  let answers: Subject<SearchActionGroup[]>;
  let queries: SearchActionQuery[];

  const input = (): HTMLInputElement => render.element.querySelector<HTMLInputElement>('input[role="combobox"]')!;
  const settle = async (): Promise<void> => {
    await render.fixture.whenStable();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({});
    answers = new Subject<SearchActionGroup[]>();
    queries = [];

    render = renderUnderOnPush(SearchActionComponent, { debounce: 10, groups: [] });
    render.component.queryChange.subscribe((query: SearchActionQuery) => queries.push(query));
    answers.subscribe((groups: SearchActionGroup[]) => render.setInput('groups', groups));
  });

  afterEach(() => {
    render.fixture.destroy();
  });

  it('shows the no-results block once the debounce timer ends, and the results once they arrive', async () => {
    input().focus();
    input().value = 'harb';
    input().dispatchEvent(new Event('input'));
    await settle();
    expect(document.querySelector('.lib-search-action-empty')).toBeNull();

    await new Promise((resolve: (value: unknown) => void) => setTimeout(resolve, 30));
    await settle();
    expect(queries).toEqual([{ query: 'harb', scopeId: null }]);
    expect(document.querySelector('.lib-search-action-empty')).not.toBeNull();

    answers.next([{ id: 'records', label: 'Records', items: [{ id: 'r1', label: 'Harbor Expansion' }] }]);
    await settle();
    expect(document.querySelector('.lib-search-action-empty')).toBeNull();
    expect(document.querySelector('[role="option"]')?.textContent).toContain('Harbor Expansion');
    expect(render.element.querySelector('.lib-search-action-live')?.textContent?.trim()).toBe('1 result');
  });
});
