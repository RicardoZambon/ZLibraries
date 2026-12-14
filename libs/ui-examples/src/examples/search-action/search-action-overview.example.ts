import { Component, input, signal } from '@angular/core';
import {
  SearchActionComponent,
  SearchActionGroup,
  SearchActionQuery,
  SearchActionSelection,
} from '@zambon-dev/ui/library';
import { SCOPES, searchCatalogue } from './search-action-data';

/**
 * The field in a toolbar. Type to find records and actions, `>` first for actions only, and press
 * Ctrl+K (⌘K) or `/` to focus it from anywhere on the page.
 */
@Component({
  selector: 'example-search-action-overview',
  imports: [SearchActionComponent],
  template: `
    <div class="flex flex-col gap-3 p-4">
      <div class="example-toolbar flex min-w-0 items-center gap-3">
        <strong class="mr-auto">Workspace</strong>
        <lib-search-action
          [groups]="groups()"
          [scopes]="scopes"
          [disabled]="disabled()"
          [compactBelow]="compactBelow()"
          [sheetBelow]="sheetBelow()"
          (queryChange)="search($event)"
          (itemSelect)="lastChoice.set($event)"
        ></lib-search-action>
      </div>
      <p class="text-sm">
        @if (lastChoice(); as choice) {
          Chose “{{ choice.item.label }}”{{ choice.newTab ? ' in a new tab' : '' }}.
        } @else {
          Nothing chosen yet.
        }
      </p>
    </div>
  `,
})
export class SearchActionOverviewExample {
  /** Viewport width below which the field becomes an icon button. */
  public readonly compactBelow = input(1024);
  /** Viewport width below which the field opens as a full-screen sheet. */
  public readonly sheetBelow = input(768);
  /** Disables the field. */
  public readonly disabled = input(false);

  protected readonly scopes = SCOPES;
  protected readonly groups = signal<SearchActionGroup[]>(searchCatalogue({ query: '', scopeId: null }));
  protected readonly lastChoice = signal<SearchActionSelection | null>(null);

  protected search(query: SearchActionQuery): void {
    this.groups.set(searchCatalogue(query));
  }
}
