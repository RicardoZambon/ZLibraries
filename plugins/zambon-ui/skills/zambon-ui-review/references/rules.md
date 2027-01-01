# Rules

What breaks each rule, what is allowed, and how to fix it. Code for the fixes is in
[patterns.md](patterns.md).

Contents: [SETUP](#setup) · [NAV](#nav) · [VIEW](#view) · [LAYOUT](#layout) · [AUDIT](#audit) · [BUTTON](#button) ·
[FILTER](#filter) · [SELECT](#select) · [CMP](#cmp) · [CODE](#code)

## SETUP

The rest of the library assumes this wiring. Without it, tabs and buttons fail at run time, not at
build time.

Check that:

- Imports use `@zambon-dev/ui/library`, `/framework` and `/shared`. The packages
  `@zambon-dev/library`, `@zambon-dev/framework` and `@zambon-dev/shared` are retired.
- Signed-in pages are children of a route whose component is `MainLayoutComponent`, guarded by
  `AuthGuard`. Sign-in comes from `SharedAuthModule`.
- The app config provides `CustomReuseStrategy` as `RouteReuseStrategy`, `APP_CONFIG`, `AuthService`
  aliased to `AuthenticationService`, `SidebarService`, `GridConfigsProvider` as
  `FrameworkGridConfigsProvider`, the interceptors and the translations.
- `JwtModule` has the sign-in and refresh endpoints in `disallowedRoutes`. Without them, the refresh
  request waits for itself: once a session expires, no request is sent and nobody can sign in again.
- The `SidebarService` subclass answers `getMenuFromUrl` with the menu whose URL matches, and with
  `EMPTY` when none does. A fallback to some other menu titles a reloaded record wrongly until its data
  arrives. Up to 1.22.1 it must not answer synchronously, as `of(menu)` does: the tab does not exist
  yet, the title is lost, and a reloaded list shows a spinner in its tab for good. Later versions
  handle it. See [Setup](patterns.md#setup).
- The build loads `theme.css` and then `common.scss`, and copies both i18n folders.

**Allowed:** an application still on Angular 19 cannot use `@zambon-dev/ui`, which needs Angular 22.
Report the upgrade as a prerequisite, and review the other rules against what it has.

## NAV

Each tab keeps a history and keeps its views alive. Navigation that goes around `TabService` changes
the view but not the tab, and the two drift apart: the wrong tab title, a Back that goes nowhere,
the same record open twice.

Breaks the rule:

- A page route with no ancestor marked `[FRAMEWORK_VIEW_TYPE]`. It does not open in a tab.
- `Router.navigate`, `navigateByUrl`, `routerLink`, an `href` to an application page, `window.open`
  or `location.href` for an application page.
- A route path with two segments, such as `'sales/customers'`. The framework rebuilds URLs from the
  route tree and gets it wrong. Nest one segment per route.
- A page that no sidebar menu or button leads to. A menu whose `url` does not match a route.
- Own menus, navigation bars, breadcrumbs, back buttons, or `mat-tab`-like tabs that switch pages.

Fix:

| Navigation                     | Use                                                                       |
| ------------------------------ | ------------------------------------------------------------------------- |
| Open a page                    | A `SidebarMenu` with the route's URL                                      |
| List to new or existing record | `framework-button-new`, `framework-button-open-record`                    |
| Between views of one record    | Child routes of the details route; the Views button lists them            |
| To a related record            | `tabService.navigateCurrentTab(new Tab({ entityBaseUrl: url, url }))`     |
| To a page in a new tab         | `tabService.openTab(new Tab({ url, title, isTitleLoading: false }))`      |
| Back                           | The breadcrumbs, or `tabService.navigateBackOrCloseActiveTab()` from code |
| An external site               | A `SidebarMenu` with `openMode`, or a link with `target="_blank"`         |

**Allowed:** sign-in, error and public pages outside `MainLayoutComponent`. A guard or interceptor
that redirects to sign-in. `redirectTo`.

## VIEW

A page is a **list view** or a **details view**. Nothing else opens in a tab.

| Page           | Route `data`                | Route `component`                | Your class extends  |
| -------------- | --------------------------- | -------------------------------- | ------------------- |
| List view      | `FrameworkViewType.List`    | `DefaultTabViewComponent`        | `TabViewList<TRow>` |
| Dashboard      | `FrameworkViewType.List`    | `DefaultTabViewComponent`        | `TabViewBase`       |
| Details view   | `FrameworkViewType.Details` | `DefaultDetailsTabViewComponent` | none: it is a route |
| … its form     | child of the details route  | your component                   | `FormView<TEntity>` |
| … its lists    | child of the details route  | your component                   | `ListView<TE, TR>`  |
| … list in form | no route                    | none                             | `ChildList<TE>`     |

**Mind the name.** The class `ListView` is not for a list page. It is for a list _inside a record_,
scoped to the record's ID. A list page extends `TabViewList`. The wrong one happens to work today,
so report it as the wrong class, not as a crash.

Breaks the rule:

- A page class that extends none of these, or handles its own loading, subscriptions and ribbon.
- A record that opens in a modal or below the list, when it has its own data to view and edit.
- One component that shows both the list and the record, switched by a flag.
- Separate create and edit pages. `/new` is the same details route, and the form starts in edit mode.
- A form view that loads or saves by itself. That belongs in the `DataProviderService`.
- A details route without `dataProvider`, or with a parameter that is not `:id`.
- List and details routes that are not siblings. New and Open build `<list>/new` and `<list>/<id>`.
- Record sections split in home-made tabs. Use child views for separate data, and
  `lib-group-scroll-spy` with `lib-group-accordion` for the parts of one long form.
- A child view without a `data` object. The Views menu leaves it out.

**Allowed:** a small lookup collection with no record page, such as units, can be a list alone; its
ribbon then has no New or Open. A small edit inside a record can be a modal based on `ViewModal`,
`MultiEditorModal` or `MultiSelectModal`.

## LAYOUT

The users know the two views from every other application. The same button in another place, or a
record that opens in another state, makes them stop and look. [showcase.md](showcase.md) has every
detail. These are the ones that go wrong most:

- A list without Delete or Export, while the application can delete or export in some other way.
- Buttons in another order: it is New, Open, Delete, and then Filter, Refresh, Export.
- Delete on a record. It belongs on the list.
- An Undo, Discard, Back or Close button on a record. Edit turns into Cancel, which does that.
- A record that opens ready to edit, or a page that calls `beginEdit()` for a saved record.
- Breadcrumbs that are hidden, always or on the first page of a tab.
- A record without `lib-group-scroll-spy`, or with fields outside a `lib-group-accordion`.
- A title, a summary or a maximum width that the page adds around the grid or the form.
- A phone version of a page, with its own buttons, menu or order.

**Allowed:** more ribbon groups for the application's own actions, after the standard ones. A lookup
list with the General group alone. No Edit or Save on a record the user may not change. A button the
backend has no action for: list it under open questions.

An application may have chosen something else on purpose, and say so in its notes. It is still a
finding. Report it with the reason the notes give.

## AUDIT

Every details view of an **auditable** entity has the audit history as a child view:
`ServicesHistoryViewComponent`, with `controllerName`, `icon` and `title` in its route data.

Decide from evidence whether an entity is auditable, in this order:

1. The backend entity extends `AuditableEntity<…>` or `AuditableEntityBase` from ZDatabase, directly
   or through the application's own base class. Follow the chain.
2. The backend controller, or its OpenAPI file, has `POST {controller}/{id}/Audit`.
3. Another part of the frontend already reads that entity's history.

| Evidence                                    | Result                                                               |
| ------------------------------------------- | -------------------------------------------------------------------- |
| Auditable, the endpoint exists              | A finding. Add the view.                                             |
| Auditable, but there is no `/Audit` action  | A finding, plus a backend gap. Do not ship a view that answers 404.  |
| The backend shows that it is not auditable  | No finding. Mark the page "n/a" and name the entity you checked.     |
| No backend to look at, nothing in the front | An open question with the entity's name. Do not guess in either way. |

`controllerName` is the API controller's route name, not the entity's. Check it in the service that
calls the API.

A home-made history grid or "changed by" panel is also a finding. Replace it with this view.

## BUTTON

Every action of a page is in the ribbon. The user always finds it in the same place, the ribbon
adapts to narrow screens, and `allowedActions` hides what the user may not do.

A page publishes its buttons in `<ng-template #ribbon>`, inside `lib-ribbon-group`s. It never renders
`lib-ribbon` itself; the shell does.

Breaks the rule:

- `<button>`, `<lib-button>`, `<a (click)>` or a clickable `<div>` or `<i>` in a view, wherever it
  stands: above the grid, under the form, in a card header, in a cell.
- A `framework-button-*` outside the ribbon.
- A generic button that repeats a ready-made one: New, Open, Edit, Save, Delete, Refresh, Filters,
  Export. Use the ready-made one.
- A plain `lib-ribbon-button` or `lib-button` in a ribbon group. The group does not count it as a
  child, and a group with no counted child stays hidden. Use `framework-button`.
- Save and Cancel buttons at the foot of a form. Edit turns into Cancel, and Save has a menu for
  "and close" and "and new".

Fix for an action the library has no button for: `framework-button` with an `(action)`. For an action
that needs a confirmation, `framework-button-confirm` on a page with a grid. See
[Actions on a record](patterns.md#actions-on-a-record) for a form page.

**Allowed**, because these are not page actions or cannot reach the ribbon:

- The footer of a `lib-modal`.
- A **child list inside a form** (`ChildList`). It has its own dataset, so its buttons go in the
  grid's own toolbar: `<ng-container buttons>` with `[showButtons]="true"`, and still only
  `framework-button-*` with `iconSize="small"`. This is what the library's showcase does. A list
  that is a view of its own uses the ribbon.
- **Row actions**: a grid column with `type: 'actions'`. Only for an action that belongs to one row
  and has no ribbon equivalent. Edit, Open and Delete stay in the ribbon.
- Controls inside a library component, and the sign-in page.
- A dashboard card that opens a page, if it does so through `TabService`.

## FILTER

A grid is filtered only through `framework-button-filters` in the ribbon. It opens the fields in a
modal, applies them to the dataset, turns its icon amber while a filter is on, and shows its own
Clear button.

Breaks the rule:

- Inputs, selects, chips, date pickers or a filter panel above or beside a grid.
- Own Filter, Search, Apply or Clear buttons, in the view, in the grid's toolbar or in the ribbon.
- A page that calls `dataset.setFilters()` itself, or filters the loaded rows in memory. The grid
  loads in blocks, so that only filters what happens to be loaded.

Fix: one component per list that extends `FiltersBase` and wraps `framework-button-filters`, placed
in the ribbon's general group. See [Filters](patterns.md#filters).

**Allowed:** the grid's own `quickSearch` setting, for one free-text search that the API supports. It
is part of `lib-data-grid`, and does not replace the Filters button for anything by field. Default
filters set from code through `FiltersBase.setFilters()`.

A list without any filter is not a finding by itself. Report it only when the backend accepts
filters that the user cannot reach.

## SELECT

Every dropdown is a `lib-catalog-select`, in forms, filters and modals.

| Entries                                       | Use                                                                       |
| --------------------------------------------- | ------------------------------------------------------------------------- |
| Records from the backend: customers, users    | `[searchEndpoint]` with the full catalog URL                              |
| A fixed set: an enum, a status, yes or no     | `[entriesList]` defined in the frontend, no request                       |
| A fixed set with only a few entries           | The same, with `[searchable]="false"`                                     |
| Depends on another field, such as city, state | `[searchEndpoint]` with `[filters]`                                       |
| Several values                                | `lib-multi-select`, as a `MultiSelectModal`. The catalog select picks one |

Breaks the rule:

- `<select>`, `<datalist>`, radio buttons, or a dropdown from another library.
- A fixed set loaded from an endpoint. Define it in the frontend, once, next to the enum.
- A request that loads all records to fill `[entriesList]`. Use `[searchEndpoint]`.
- The same entries list repeated in several components.

Traps:

- The display text is shown as it is, **not** translated. A translation key in `display` shows the
  key. Pass translated observables: `TranslateService.get(key)`, or the `enumTranslate` pipe.
- `displayControlName` is required. For an endpoint catalog, the record must bring the text too, such
  as `customerName` beside `customerID`, or the field shows empty when the record opens.
- The Filters button drops empty values, and `false` counts as empty. A yes/no filter needs entries
  with the values `'true'` and `'false'`, or `1` and `0`.
- The endpoint is used as given. Build it from `APP_CONFIG.BASE_URL`.
- Every filled field has a clear button. Where a value must always be chosen, set
  `[clearable]="false"` instead of hiding the button with CSS or writing the old value back.

## CMP

Use the library component when one covers the need; [components.md](components.md) has the map.
"Similar" is about the job, not the looks: a custom status pill is a `lib-badge` even when its
corners differ. Losing a minor visual detail is expected.

Breaks the rule:

- Native inputs, tables, dialogs, `confirm()` and `alert()`, where a component exists.
- Components from Material, PrimeNG, Bootstrap, ag-Grid, ngx-toastr, SweetAlert and the like.
- A component of the application that repeats a library one, such as `app-data-table`, `app-modal`
  or `app-status-badge`. The scanner does not find these: read the shared folders.
- A wrapper around a library component that only passes inputs through.
- A cell `template` that only formats a value. Use the column's `type`: `number`, `currency`,
  `percent`, `date`, `datetime`, `boolean`, `enum`, `badge`.
- A plain field where the map names a more specific one: a currency or percentage that uses
  `type="number"` instead of `lib-number-input`.
- CSS that restyles a library component from outside. Override its tokens instead.
- The deprecated `*Legacy*` classes and the `LibraryModule` and `Framework*Module` modules.

Remove the other library from `package.json` once nothing uses it.

## CODE

These follow from how the library works. Report them after the rules above.

- **Translations.** Every visible text is a translation key, present in every language file with a real
  text. A dialog titled "Title" is a placeholder somebody forgot.
  `lib-ribbon-group` and `lib-group-accordion` do not translate their `label`: pipe it yourself.
  Most other labels are translated for you, so piping them is redundant but harmless.
- **Signals.** The components compile to OnPush. A value a template reads and that changes later is a
  signal. A plain field set inside `.subscribe()` leaves the screen stale. No `ChangeDetectorRef`.
- **Tokens.** Colours come from the theme tokens, so that the dark theme works. No hex colours, and
  no raw palette classes such as `text-blue-600` or `bg-white` outside an icon's `color` input.
- **Accessible names.** An icon-only button has an `ariaLabel`.
