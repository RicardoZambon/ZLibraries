import { Component, input, signal } from '@angular/core';
import {
  BadgeComponent,
  ButtonComponent,
  SearchActionComponent,
  SearchActionGroup,
  SearchActionLabels,
  SearchActionQuery,
} from '@zambon-dev/ui/library';
import { SCOPES, searchCatalogue } from './search-action-data';

/**
 * Your own row through the `#item` template, your own no-results block through
 * `[searchActionEmpty]`, and texts of your own through `labels`. The no-results button calls
 * `setQuery` to clear the text and switch to the Actions scope. A button in a slot joins the field's
 * Tab order: Tab from the field reaches it, and Esc returns to the field.
 */
@Component({
  selector: 'example-search-action-custom',
  imports: [BadgeComponent, ButtonComponent, SearchActionComponent],
  template: `
    <div class="flex min-w-0 items-center gap-3 p-4">
      <strong class="mr-auto">Workspace</strong>
      <lib-search-action
        #searchField
        placeholder="Find a project or report"
        [groups]="groups()"
        [scopes]="scopes"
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
          <lib-button intent="secondary" icon="fa-solid fa-bolt" (click)="searchField.setQuery('', 'actions')">
            Show all actions
          </lib-button>
        </div>
      </lib-search-action>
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

  protected readonly scopes = SCOPES;

  protected search(query: SearchActionQuery): void {
    this.query.set(query.query);
    this.groups.set(searchCatalogue(query));
  }
}
