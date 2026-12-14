import { Component, input, signal } from '@angular/core';
import {
  BadgeComponent,
  ButtonComponent,
  SearchActionComponent,
  SearchActionGroup,
  SearchActionLabels,
  SearchActionQuery,
} from '@zambon-dev/ui/library';
import { searchCatalogue } from './search-action-data';

/**
 * Your own row through the `#item` template, your own no-results block through
 * `[searchActionEmpty]`, and texts of your own through `labels`. A button in a slot joins the field's
 * Tab order: Tab from the field reaches it, and Esc returns to the field.
 */
@Component({
  selector: 'example-search-action-custom',
  imports: [BadgeComponent, ButtonComponent, SearchActionComponent],
  template: `
    <div class="flex flex-col gap-3 p-4">
      <div class="flex min-w-0 items-center gap-3">
        <strong class="mr-auto">Workspace</strong>
        <lib-search-action
          placeholder="Find a project or report"
          [groups]="groups()"
          [labels]="labels"
          [compactBelow]="compactBelow()"
          [sheetBelow]="sheetBelow()"
          (queryChange)="search($event)"
        >
          <ng-template #item let-item>
            <span class="flex min-w-0 flex-1 flex-col">
              <span class="truncate">{{ item.label }}</span>
              @if (item.description) {
                <small class="truncate">{{ item.description }}</small>
              }
            </span>
            <lib-badge [intent]="item.kind === 'action' ? 'info' : 'neutral'">{{ item.kind }}</lib-badge>
          </ng-template>

          <div searchActionEmpty class="flex flex-col items-center gap-1 text-center">
            <strong>Nothing matches “{{ query() }}”</strong>
            <span>Search by project code, such as PRJ-1043.</span>
            <lib-button intent="secondary" icon="fa-solid fa-arrow-right" (click)="searchEverywhere()">
              Search all modules
            </lib-button>
          </div>
        </lib-search-action>
      </div>
      @if (everywhere()) {
        <p class="text-sm">Searched all modules for “{{ everywhere() }}”.</p>
      }
    </div>
  `,
})
export class SearchActionCustomExample {
  /** Viewport width below which the field becomes an icon button. */
  public readonly compactBelow = input(1024);
  /** Viewport width below which the field opens as a full-screen sheet. */
  public readonly sheetBelow = input(768);

  /** Only the keys you change; the rest keep their English defaults. */
  protected readonly labels: Partial<SearchActionLabels> = {
    resultCount: (count: number) => (count === 1 ? 'One match' : `${count} matches`),
    hintSelect: 'go',
  };

  protected readonly query = signal('');
  protected readonly groups = signal<SearchActionGroup[]>(searchCatalogue({ query: '', scopeId: null }));

  /** Stands in for a wider search your app would run. */
  protected searchEverywhere(): void {
    this.everywhere.set(this.query());
  }

  /** The last query sent to the wider search. */
  protected readonly everywhere = signal('');

  protected search(query: SearchActionQuery): void {
    this.query.set(query.query);
    this.groups.set(searchCatalogue(query));
  }
}
