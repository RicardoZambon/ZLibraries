import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslateModule } from '@ngx-translate/core';
import { Observable, of } from 'rxjs';
import { ISidebarProfile, SIDEBAR_CONFIGS, SidebarConfigs, SidebarMenu, SidebarRegion } from '../../models';
import { SidebarService } from '../../services';
import { SidebarComponent } from './sidebar.component';

class MockSidebarService extends SidebarService {
  public getMenuFromUrl(url: string): Observable<SidebarMenu> {
    return of(new SidebarMenu({ url }));
  }
  public getUserProfile(): ISidebarProfile | undefined {
    return undefined;
  }
  protected loadMenus(_parent: SidebarMenu | null): Observable<SidebarMenu[]> {
    return of([new SidebarMenu({ id: 1, label: 'Dashboard', icon: 'fa-chart-line', url: '/dashboard' })]);
  }
}

describe(SidebarComponent.name, () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SidebarComponent, TranslateModule.forRoot()],
      providers: [
        { provide: SidebarService, useClass: MockSidebarService },
        { provide: SIDEBAR_CONFIGS, useValue: new SidebarConfigs() },
      ],
    }).compileComponents();
  });

  it('should create', () => {
    const fixture: ComponentFixture<SidebarComponent> = TestBed.createComponent(SidebarComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  describe('collapse button', () => {
    const toggle = (fixture: ComponentFixture<SidebarComponent>): HTMLButtonElement =>
      fixture.nativeElement.querySelector('.sidebar-toggle');

    it('is named "Toggle navigation" when no label is given', async () => {
      const fixture: ComponentFixture<SidebarComponent> = TestBed.createComponent(SidebarComponent);
      await fixture.whenStable();

      expect(toggle(fixture).getAttribute('aria-label')).toBe('Toggle navigation');
    });

    it('takes its accessible name from toggleLabel, so a consumer can translate or reword it', async () => {
      const fixture: ComponentFixture<SidebarComponent> = TestBed.createComponent(SidebarComponent);
      fixture.componentRef.setInput('toggleLabel', 'Show or hide the menu');
      await fixture.whenStable();

      expect(toggle(fixture).getAttribute('aria-label')).toBe('Show or hide the menu');
    });

    it('reports whether the sidebar is expanded, and follows each click', async () => {
      const fixture: ComponentFixture<SidebarComponent> = TestBed.createComponent(SidebarComponent);
      await fixture.whenStable();
      expect(toggle(fixture).getAttribute('aria-expanded')).toBe('true');

      toggle(fixture).click();
      await fixture.whenStable();
      expect(toggle(fixture).getAttribute('aria-expanded')).toBe('false');

      toggle(fixture).click();
      await fixture.whenStable();
      expect(toggle(fixture).getAttribute('aria-expanded')).toBe('true');
    });

    it('points aria-controls at the navigation it collapses', async () => {
      const fixture: ComponentFixture<SidebarComponent> = TestBed.createComponent(SidebarComponent);
      await fixture.whenStable();

      const navId: string = fixture.componentInstance.navId;
      expect(navId).toMatch(/^lib-sidebar-nav-\d+$/);
      expect(toggle(fixture).getAttribute('aria-controls')).toBe(navId);
      expect(fixture.nativeElement.querySelector('nav').id).toBe(navId);
    });

    it('is not drawn when showToggle is false, and comes back when it is true again', async () => {
      const fixture: ComponentFixture<SidebarComponent> = TestBed.createComponent(SidebarComponent);
      fixture.componentRef.setInput('showToggle', false);
      await fixture.whenStable();
      expect(toggle(fixture)).toBeNull();
      expect(fixture.nativeElement.querySelector('.sidebar-toolbar')).toBeNull();

      fixture.componentRef.setInput('showToggle', true);
      await fixture.whenStable();
      expect(toggle(fixture)).not.toBeNull();
    });

    it('still collapses through collapse() with the button hidden, and isExpanded follows', async () => {
      const fixture: ComponentFixture<SidebarComponent> = TestBed.createComponent(SidebarComponent);
      fixture.componentRef.setInput('showToggle', false);
      await fixture.whenStable();
      const host: HTMLElement = fixture.nativeElement;
      expect(fixture.componentInstance.isExpanded()).toBe(true);
      expect(host.classList).toContain('expanded');

      fixture.componentInstance.collapse();
      await fixture.whenStable();
      expect(fixture.componentInstance.isExpanded()).toBe(false);
      expect(host.classList).not.toContain('expanded');

      fixture.componentInstance.collapse();
      await fixture.whenStable();
      expect(fixture.componentInstance.isExpanded()).toBe(true);
      expect(host.classList).toContain('expanded');
    });
  });

  describe('an external collapse button', () => {
    @Component({
      imports: [SidebarComponent],
      template: `
        <button
          type="button"
          class="app-toggle"
          [attr.aria-controls]="sidebar.navId"
          [attr.aria-expanded]="sidebar.isExpanded()"
          (click)="sidebar.collapse()"
        >
          Menu
        </button>
        <lib-sidebar #sidebar [showToggle]="false"></lib-sidebar>
      `,
    })
    class ExternalToggleHost {}

    it('controls the navigation and reports its state through navId and isExpanded', async () => {
      const fixture: ComponentFixture<ExternalToggleHost> = TestBed.createComponent(ExternalToggleHost);
      await fixture.whenStable();
      const button: HTMLButtonElement = fixture.nativeElement.querySelector('.app-toggle');
      const nav: HTMLElement = fixture.nativeElement.querySelector('lib-sidebar nav');

      expect(button.getAttribute('aria-controls')).toBe(nav.id);
      expect(button.getAttribute('aria-expanded')).toBe('true');

      button.click();
      await fixture.whenStable();
      expect(button.getAttribute('aria-expanded')).toBe('false');

      button.click();
      await fixture.whenStable();
      expect(button.getAttribute('aria-expanded')).toBe('true');
    });
  });

  describe('navigation landmark', () => {
    const nav = (fixture: ComponentFixture<SidebarComponent>): HTMLElement =>
      fixture.nativeElement.querySelector('nav');

    it('is named "Main navigation" when no label is given', async () => {
      const fixture: ComponentFixture<SidebarComponent> = TestBed.createComponent(SidebarComponent);
      await fixture.whenStable();

      expect(nav(fixture).getAttribute('aria-label')).toBe('Main navigation');
    });

    it('takes its name from navLabel, and an empty one leaves it unnamed', async () => {
      const fixture: ComponentFixture<SidebarComponent> = TestBed.createComponent(SidebarComponent);
      fixture.componentRef.setInput('navLabel', 'Menu principal');
      await fixture.whenStable();
      expect(nav(fixture).getAttribute('aria-label')).toBe('Menu principal');

      fixture.componentRef.setInput('navLabel', '');
      await fixture.whenStable();
      expect(nav(fixture).hasAttribute('aria-label')).toBe(false);
    });
  });
});

describe(`${SidebarComponent.name} region grouping`, () => {
  /** Root menus the service hands back, and the children each parent resolves to. */
  let childrenByParentID: Map<number, SidebarMenu[]>;
  let loadedParentIDs: number[];
  let roots: SidebarMenu[];

  class GroupingSidebarService extends SidebarService {
    public getMenuFromUrl(url: string): Observable<SidebarMenu> {
      return of(new SidebarMenu({ url }));
    }
    public getUserProfile(): ISidebarProfile | undefined {
      return undefined;
    }
    protected loadMenus(parent: SidebarMenu | null): Observable<SidebarMenu[]> {
      if (parent === null) {
        return of(roots);
      }

      loadedParentIDs.push(parent.id);

      return of(childrenByParentID.get(parent.id) ?? []);
    }
  }

  /** Reads the grouped regions the template renders. */
  function render(shouldDeriveAreasFromRootMenus: boolean): SidebarRegion[] {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [SidebarComponent, TranslateModule.forRoot()],
      providers: [
        { provide: SidebarService, useClass: GroupingSidebarService },
        { provide: SIDEBAR_CONFIGS, useValue: new SidebarConfigs({ shouldDeriveAreasFromRootMenus }) },
      ],
    });

    const fixture: ComponentFixture<SidebarComponent> = TestBed.createComponent(SidebarComponent);
    fixture.detectChanges();

    //  is a signal now, so the spec reads it the way the template does.
    const regions = (<Record<string, unknown>>(<unknown>fixture.componentInstance))['regions'];
    return (<() => SidebarRegion[]>regions)();
  }

  function menu(options: Partial<SidebarMenu>): SidebarMenu {
    return new SidebarMenu(options);
  }

  beforeEach(() => {
    childrenByParentID = new Map<number, SidebarMenu[]>();
    loadedParentIDs = [];
    roots = [];
  });

  describe('by region label (the default)', () => {
    it('groups top-level items under their region, in first-appearance order', () => {
      roots = [
        menu({ id: 1, label: 'Dashboard', url: '/dashboard', region: 'Region-Main' }),
        menu({ id: 2, label: 'Users', url: '/users', region: 'Region-Admin' }),
        menu({ id: 3, label: 'Customers', url: '/customers', region: 'Region-Main' }),
      ];

      const regions: SidebarRegion[] = render(false);

      expect(regions.map((region: SidebarRegion) => region.name)).toEqual(['Region-Main', 'Region-Admin']);
      expect(regions[0].items.map((item: SidebarMenu) => item.id)).toEqual([1, 3]);
      expect(regions[1].items.map((item: SidebarMenu) => item.id)).toEqual([2]);
    });

    it('leaves a parent collapsible rather than treating it as an area', () => {
      roots = [menu({ id: 1, label: 'Reports', childCount: 2 })];

      const regions: SidebarRegion[] = render(false);

      expect(regions.length).toBe(1);
      expect(regions[0].name).toBeUndefined();
      expect(regions[0].items.map((item: SidebarMenu) => item.id)).toEqual([1]);
      expect(loadedParentIDs).toEqual([]);
    });
  });

  describe('by root menu (areas derived from the tree)', () => {
    it('turns a childed top-level menu with no URL into a header lending its children', () => {
      roots = [menu({ id: 1, label: 'Region-Main', childCount: 2 })];
      childrenByParentID.set(1, [
        menu({ id: 11, label: 'Dashboard', url: '/dashboard' }),
        menu({ id: 12, label: 'Customers', url: '/customers' }),
      ]);

      const regions: SidebarRegion[] = render(true);

      expect(regions.length).toBe(1);
      expect(regions[0].name).toBe('Region-Main');
      expect(regions[0].items.map((item: SidebarMenu) => item.id)).toEqual([11, 12]);
    });

    it('loads those children up front, since nothing will click the parent open', () => {
      roots = [menu({ id: 1, label: 'Region-Main', childCount: 1 })];
      childrenByParentID.set(1, [menu({ id: 11, label: 'Dashboard', url: '/dashboard' })]);

      render(true);

      expect(loadedParentIDs).toEqual([1]);
    });

    it('keeps a top-level menu that has its own URL as an item, not an area', () => {
      roots = [
        menu({ id: 1, label: 'Region-Main', childCount: 1 }),
        menu({ id: 2, label: 'Dashboard', url: '/dashboard' }),
      ];
      childrenByParentID.set(1, [menu({ id: 11, label: 'Customers', url: '/customers' })]);

      const regions: SidebarRegion[] = render(true);

      expect(regions.map((region: SidebarRegion) => region.name)).toEqual(['Region-Main', undefined]);
      expect(regions[1].items.map((item: SidebarMenu) => item.id)).toEqual([2]);
    });

    it('keeps a parent that also carries a URL collapsible rather than making it an area', () => {
      roots = [menu({ id: 1, label: 'Reports', childCount: 1, url: '/reports' })];
      childrenByParentID.set(1, [menu({ id: 11, label: 'Monthly', url: '/reports/monthly' })]);

      const regions: SidebarRegion[] = render(true);

      expect(regions[0].name).toBeUndefined();
      expect(regions[0].items.map((item: SidebarMenu) => item.id)).toEqual([1]);
      expect(loadedParentIDs).toEqual([]);
    });

    it('renders a menu with no areas at all, which forkJoin would otherwise stall on', () => {
      roots = [menu({ id: 1, label: 'Dashboard', url: '/dashboard' })];

      const regions: SidebarRegion[] = render(true);

      expect(regions.length).toBe(1);
      expect(regions[0].items.map((item: SidebarMenu) => item.id)).toEqual([1]);
    });

    it('preserves the original order when areas and plain items are interleaved', () => {
      roots = [
        menu({ id: 1, label: 'Dashboard', url: '/dashboard' }),
        menu({ id: 2, label: 'Region-Admin', childCount: 1 }),
      ];
      childrenByParentID.set(2, [menu({ id: 21, label: 'Users', url: '/users' })]);

      const regions: SidebarRegion[] = render(true);

      expect(regions.map((region: SidebarRegion) => region.name)).toEqual([undefined, 'Region-Admin']);
    });
  });
});
