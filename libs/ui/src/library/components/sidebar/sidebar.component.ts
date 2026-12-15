import {
  AfterViewInit,
  Component,
  computed,
  HostListener,
  inject,
  input,
  InputSignal,
  OnInit,
  Signal,
  signal,
  WritableSignal,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { forkJoin, map, merge, Observable, of, switchMap, take, takeUntil } from 'rxjs';
import { SIDEBAR_CONFIGS, SidebarConfigs, SidebarMenu, SidebarRegion } from '../../models';
import { SidebarService } from '../../services';
import { BaseComponent } from '../base.component';
import { SidebarItemComponent } from '../sidebar-item/sidebar-item.component';

let nextSidebarId = 0;

/**
 * The application's navigation sidebar. Loads its menus through `SidebarService`, groups them
 * into regions and closes itself on navigation, Escape or a click outside it on small screens.
 */
@Component({
  selector: 'lib-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss'],
  imports: [SidebarItemComponent, TranslatePipe],
  host: {
    '[class.active]': 'isActive',
    '[class.expanded]': '!isCollapsed',
  },
})
export class SidebarComponent extends BaseComponent implements AfterViewInit, OnInit {
  //#region ViewChilds, Inputs, Outputs
  /**
   * The accessible name of the collapse button. The library ships no translations, so pass the
   * text in the user's language. Defaults to `Toggle navigation`.
   */
  public readonly toggleLabel: InputSignal<string> = input('Toggle navigation');

  /**
   * The accessible name of the menu's `<nav>` landmark, which tells it apart from other navigation
   * on the page. Pass it in the user's language. An empty string leaves the landmark unnamed.
   * Defaults to `Main navigation`.
   */
  public readonly navLabel: InputSignal<string> = input('Main navigation');

  /**
   * Whether the sidebar draws its own collapse button. Defaults to `true`. Set it to `false` when
   * the application has its own button, for example in a toolbar on small screens. That button
   * calls `collapse()`, points `aria-controls` at `navId` and binds `aria-expanded` to
   * `isExpanded()`. Collapsing and its transitions work the same either way.
   */
  public readonly showToggle: InputSignal<boolean> = input(true);
  //#endregion

  //#region Host listeners
  @HostListener('body:mousedown', ['$event'])
  protected onBodyMouseDown(event: MouseEvent): void {
    if (this.isActive && event.target) {
      const target: HTMLElement = <HTMLElement>event.target;
      this.wasClickedOutside = (event.button === 0 && !target.closest('lib-sidebar')) ?? false;
    }
  }

  @HostListener('body:mouseup', ['$event'])
  protected onBodyMouseUp(_event: MouseEvent): void {
    if (this.wasClickedOutside) {
      this.wasClickedOutside = false;
      this.deactivate();
    }
  }

  @HostListener('document:keydown.escape', ['$event'])
  protected onDocumentKeyDown(event: Event): void {
    event = event || window.event;

    // keyCode is the fallback for engines predating KeyboardEvent.key.
    const isEscapeKey: boolean =
      'key' in event ? event.key === 'Escape' || event.key === 'Esc' : (<KeyboardEvent>event).keyCode === 27;

    if (isEscapeKey) {
      this.deactivate();
    }
  }

  @HostListener('window:resize', ['$event'])
  protected onResize(_event: Event): void {
    this.updateShouldActivate();
  }
  //#endregion

  //#region Variables
  private sidebarConfigs: SidebarConfigs = inject(SIDEBAR_CONFIGS);

  protected configErrorText: string = this.sidebarConfigs.errorText;
  protected configLoadingText: string = this.sidebarConfigs.loadingText;
  protected readonly hasFailed: WritableSignal<boolean> = signal(false);
  protected readonly menus: WritableSignal<SidebarMenu[]> = signal<SidebarMenu[]>([]);
  protected readonly regions: WritableSignal<SidebarRegion[]> = signal<SidebarRegion[]>([]);

  private sidebarService: SidebarService = inject(SidebarService);
  private wasClickedOutside = false;
  //#endregion

  //#region Properties
  /** The id of the sidebar's `<nav>`. Point a collapse button's `aria-controls` at it. */
  public readonly navId: string = `lib-sidebar-nav-${nextSidebarId++}`;

  /** Whether the sidebar is expanded. Bind a collapse button's `aria-expanded` to it. */
  public readonly isExpanded: Signal<boolean> = computed(() => !this.sidebarService.isCollapsed);

  protected get isActive(): boolean {
    return this.sidebarService.isActive;
  }

  protected get isCollapsed(): boolean {
    return this.sidebarService.isCollapsed;
  }

  protected readonly isLoading: Signal<boolean> = computed(() => this.menus().length === 0);
  //#endregion

  //#region Constructor and Angular life cycle methods
  constructor() {
    super();
  }

  public ngAfterViewInit(): void {
    this.updateShouldActivate();
  }

  public ngOnInit(): void {
    merge(this.sidebarService.menuUrlSelected, this.sidebarService.menuExternalUrlSelected)
      .pipe(takeUntil(this.destroy$))
      .subscribe((_menu: SidebarMenu) => this.deactivate());

    this.sidebarService
      .loadRoot()
      .pipe(
        take(1),
        switchMap((menus: SidebarMenu[]) => this.loadAreaChildren(menus)),
      )
      .subscribe({
        next: (menus: SidebarMenu[]) => {
          this.menus.set(menus);
          this.regions.set(this.groupIntoRegions(menus));
        },
        error: () => this.hasFailed.set(true),
      });
  }
  //#endregion

  //#region Event handlers
  //#endregion

  //#region Public methods
  /** Toggles the sidebar between collapsed and expanded. Collapsing also clears the selected menus. */
  public collapse(): void {
    this.sidebarService.isCollapsed = !this.sidebarService.isCollapsed;
    this.sidebarService.isActive = false;

    if (this.sidebarService.isCollapsed) {
      this.sidebarService.deselectAll();
    }

    this.updateShouldActivate();
  }
  //#endregion

  //#region Private methods
  protected trackByFn(_index: number, item: SidebarMenu): number {
    return item.id;
  }

  protected trackByRegion(_index: number, region: SidebarRegion): string {
    return region.name ?? '';
  }

  /** Whether this top-level menu stands for an area rather than a destination of its own. */
  private isArea(menu: SidebarMenu): boolean {
    return menu.childCount > 0 && (menu.url?.length ?? 0) === 0;
  }

  // Group top-level menus into regions by their optional `region` label, preserving
  // first-appearance order. Ungrouped menus fall into a single header-less region.
  private groupByRegionLabel(menus: SidebarMenu[]): SidebarRegion[] {
    const regions: SidebarRegion[] = [];
    const byName: Map<string | undefined, SidebarRegion> = new Map<string | undefined, SidebarRegion>();

    menus.forEach((menu: SidebarMenu) => {
      let region: SidebarRegion | undefined = byName.get(menu.region);
      if (!region) {
        region = { name: menu.region, items: [] };
        byName.set(menu.region, region);
        regions.push(region);
      }
      region.items.push(menu);
    });

    return regions;
  }

  // Derive the regions from the tree: an area menu becomes a header and lends the group its own
  // children, so the area carries one translated label and one order instead of a string repeated
  // across every item. Anything that is not an area keeps falling into a header-less region, which
  // is created where the first such item appears so the original ordering still holds.
  private groupByRootMenus(menus: SidebarMenu[]): SidebarRegion[] {
    const regions: SidebarRegion[] = [];
    let ungrouped: SidebarRegion | undefined;

    menus.forEach((menu: SidebarMenu) => {
      if (this.isArea(menu)) {
        regions.push({ name: menu.label, items: menu.children });
        return;
      }

      if (!ungrouped) {
        ungrouped = { name: undefined, items: [] };
        regions.push(ungrouped);
      }

      ungrouped.items.push(menu);
    });

    return regions;
  }

  private groupIntoRegions(menus: SidebarMenu[]): SidebarRegion[] {
    return this.sidebarConfigs.shouldDeriveAreasFromRootMenus
      ? this.groupByRootMenus(menus)
      : this.groupByRegionLabel(menus);
  }

  /**
   * Fetches the children of every area up front, because they are rendered flat rather than
   * behind a click, so the lazy load a collapsible parent relies on would never be triggered.
   */
  private loadAreaChildren(menus: SidebarMenu[]): Observable<SidebarMenu[]> {
    if (!this.sidebarConfigs.shouldDeriveAreasFromRootMenus) {
      return of(menus);
    }

    const areas: SidebarMenu[] = menus.filter((menu: SidebarMenu) => this.isArea(menu));

    // forkJoin never emits on an empty array, so a menu with no areas has to short-circuit.
    if (areas.length === 0) {
      return of(menus);
    }

    return forkJoin(areas.map((area: SidebarMenu) => this.sidebarService.loadChildrenFor(area))).pipe(map(() => menus));
  }

  private deactivate(): void {
    if (this.sidebarService.isActive) {
      this.sidebarService.isActive = false;
      this.sidebarService.deselectAll();
    }
  }

  private updateShouldActivate(): void {
    this.sidebarService.shouldActivate =
      (window.innerWidth <= 767 && !this.sidebarService.isCollapsed) || this.sidebarService.isCollapsed;
  }
  //#endregion
}
