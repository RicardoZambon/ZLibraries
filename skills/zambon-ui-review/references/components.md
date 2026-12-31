# From a need to a component

`library`, `framework` and `shared` are the entry points of `@zambon-dev/ui`. Check the installed
version's types before you use one: `node_modules/@zambon-dev/ui/types`.

## Pages and navigation

| Need                                     | Use                                                                   | Entry point |
| ---------------------------------------- | --------------------------------------------------------------------- | ----------- |
| Application frame, top bar, menu, tabs   | `MainLayoutComponent`, with a `SidebarService` subclass               | shared      |
| Sign-in page                             | `SharedAuthModule`, `AuthGuard`                                       | shared      |
| List page                                | `DefaultTabViewComponent` + `TabViewList`                             | framework   |
| Record page                              | `DefaultDetailsTabViewComponent` + `FormView` + `DataProviderService` | framework   |
| Change history                           | `ServicesHistoryViewComponent`                                        | shared      |
| External page inside the application     | `SidebarMenu` with `openMode`, `externalContentRoutes`                | shared      |
| Global search or command palette         | `lib-search-action`. For the toolbar, not for filtering a grid        | library     |
| Theme, language, notifications, user box | Already in the top bar                                                | shared      |

## Actions

| Need                             | Use                                                      |
| -------------------------------- | -------------------------------------------------------- |
| New, Open, Edit and Cancel, Save | `framework-button-new`, `-open-record`, `-edit`, `-save` |
| Delete, with confirmation        | `framework-button-delete`                                |
| Another action with confirmation | `framework-button-confirm`                               |
| Refresh, Export, Filters         | `framework-button-refresh`, `-export`, `-filters`        |
| Any other action                 | `framework-button`                                       |
| Switch between a record's views  | Nothing: the details shell adds `framework-button-views` |
| Action on one grid row           | A column with `type: 'actions'`                          |
| Button in a modal's footer       | `lib-button`                                             |

## Fields

| Need                                         | Use                                                              |
| -------------------------------------------- | ---------------------------------------------------------------- |
| Text, number, date, e-mail, long text        | `lib-form-input-group` with `type`                               |
| Checkbox or switch                           | `lib-form-input-group type="checkbox"`                           |
| Date with `min` and `max`, or date-time      | `lib-date-input` in the `template` of `lib-form-input-group`     |
| Currency, percentage, unit, `max`            | `lib-number-input`, in the same way                              |
| Dropdown, autocomplete, radio, lookup        | `lib-catalog-select`                                             |
| Pick many records                            | `lib-multi-select` with `MultiSelectModal`                       |
| Edit many child rows at once                 | `lib-multi-editor` with `MultiEditorModal`                       |
| File                                         | `framework-file-upload` (framework)                              |
| Group of fields with a heading               | `lib-form-group`                                                 |
| Collapsible section, long form with an index | `lib-group-accordion` inside `lib-group-scroll-spy`              |
| Read-only record text                        | The same fields: they turn into text when the form is not edited |

## Data and feedback

| Need                         | Use                                                                |
| ---------------------------- | ------------------------------------------------------------------ |
| Table, list, paging, sorting | `lib-data-grid` with a `DataGridDataset`                           |
| Total row count              | The grid's `showTotalRows`                                         |
| Status pill                  | A column with `type: 'badge'`, or `lib-badge` elsewhere            |
| Panel or card with a title   | `lib-group-container`                                              |
| Loading placeholder          | `lib-skeleton`; grids, forms and buttons already have their own    |
| Dialog                       | `lib-modal`                                                        |
| "Are you sure?"              | `framework-button-delete` or `-confirm`; `framework-confirm-modal` |
| Error dialog                 | `framework-error-modal`                                            |
| "Saved" message              | `ToastService` (framework). Save already shows its result          |
| Hint on hover                | `libTooltip`, not `title`                                          |
| Enum value as text           | A column with `type: 'enum'`                                       |

## Not in the library

Charts, maps, calendars with events, kanban boards, rich text editors, trees and wizards. Build or
bring one, keep it inside a tab shell with its actions in the ribbon, and use the theme tokens.
