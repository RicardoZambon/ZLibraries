import { Component, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SearchActionComponent, SearchActionGroup, SearchActionQuery } from '@zambon-dev/ui/library';
import { concat, map, Observable, of, Subject, switchMap, timer } from 'rxjs';
import { SCOPES, searchCatalogue } from './search-action-data';

/**
 * Records come from a slow server, actions from the app itself. The actions show at once; the
 * records group shows placeholder rows and "Searching…" until the answer arrives.
 */
@Component({
  selector: 'example-search-action-async',
  imports: [SearchActionComponent],
  template: `
    <div class="flex min-w-0 items-center gap-3 p-4">
      <strong class="mr-auto">Workspace</strong>
      <lib-search-action
        [groups]="groups()"
        [scopes]="scopes"
        [compactBelow]="compactBelow()"
        [sheetBelow]="sheetBelow()"
        (queryChange)="queries.next($event)"
      ></lib-search-action>
    </div>
  `,
})
export class SearchActionAsyncExample {
  /** How long the pretend server takes to answer, in milliseconds. */
  public readonly latency = input(800);
  /** Viewport width below which the field becomes an icon button. */
  public readonly compactBelow = input(1024);
  /** Viewport width below which the field opens as a full-screen sheet. */
  public readonly sheetBelow = input(768);

  protected readonly scopes = SCOPES;
  protected readonly groups = signal<SearchActionGroup[]>(searchCatalogue({ query: '', scopeId: null }));
  protected readonly queries = new Subject<SearchActionQuery>();

  constructor() {
    this.queries
      .pipe(
        // A newer query cancels the answer to the older one.
        switchMap((query: SearchActionQuery) => this.answer(query)),
        takeUntilDestroyed(),
      )
      .subscribe((groups: SearchActionGroup[]) => this.groups.set(groups));
  }

  private answer(query: SearchActionQuery): Observable<SearchActionGroup[]> {
    const local: SearchActionGroup[] = searchCatalogue(query);
    if (!query.query || query.scopeId === 'actions') {
      return of(local);
    }
    const waiting: SearchActionGroup[] = local.map((group: SearchActionGroup) =>
      group.id === 'records' ? { ...group, items: [], loading: true } : group,
    );
    return concat(of(waiting), timer(this.latency()).pipe(map(() => local)));
  }
}
