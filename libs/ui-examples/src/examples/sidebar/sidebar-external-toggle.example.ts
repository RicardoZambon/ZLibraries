import { Component, Injectable } from '@angular/core';
import {
  ISidebarProfile,
  SIDEBAR_CONFIGS,
  SidebarComponent,
  SidebarConfigs,
  SidebarMenu,
  SidebarService,
} from '@zambon-dev/ui/library';
import { Observable, of } from 'rxjs';

@Injectable()
class MenuService extends SidebarService {
  public getMenuFromUrl(url: string): Observable<SidebarMenu> {
    return of(new SidebarMenu({ id: 1, label: 'Dashboard', icon: 'fa-chart-line', url }));
  }

  public getUserProfile(): ISidebarProfile {
    return { name: 'Ada Lovelace', title: 'System Administrator' };
  }

  protected loadMenus(_parentMenu: SidebarMenu | null): Observable<SidebarMenu[]> {
    return of([
      new SidebarMenu({ id: 1, label: 'Dashboard', icon: 'fa-chart-line', url: '/dashboard' }),
      new SidebarMenu({ id: 2, label: 'Reports', icon: 'fa-file-lines', url: '/reports' }),
      new SidebarMenu({ id: 3, label: 'Settings', icon: 'fa-gear', url: '/settings' }),
    ]);
  }
}

/**
 * The application draws its own menu button, here in a toolbar, and hides the sidebar's handle with
 * `[showToggle]="false"`. The button calls `collapse()`, points `aria-controls` at `navId` and binds
 * `aria-expanded` to `isExpanded()`, so a screen reader hears what the sidebar's own handle says.
 */
@Component({
  selector: 'example-sidebar-external-toggle',
  imports: [SidebarComponent],
  providers: [
    { provide: SidebarService, useClass: MenuService },
    {
      provide: SIDEBAR_CONFIGS,
      useValue: new SidebarConfigs({ errorText: 'Unable to load menu', loadingText: 'Loading menu' }),
    },
  ],
  template: `
    <div
      style="height: 40rem; display: flex; flex-direction: column; gap: 0.75rem; padding: 1.5rem; background: var(--app-backdrop);"
    >
      <div>
        <button
          type="button"
          class="app-menu-button"
          style="display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0.75rem; border: 1px solid var(--color-line-strong); border-radius: var(--radius-field); background: var(--color-surface-solid); color: var(--color-content-primary);"
          [attr.aria-controls]="sidebar.navId"
          [attr.aria-expanded]="sidebar.isExpanded()"
          (click)="sidebar.collapse()"
        >
          <i class="fa-solid fa-bars" aria-hidden="true"></i>
          Menu
        </button>
      </div>
      <div style="display: flex; flex: 1; min-height: 0;">
        <lib-sidebar #sidebar [showToggle]="false"></lib-sidebar>
      </div>
    </div>
  `,
})
export class SidebarExternalToggleExample {}
