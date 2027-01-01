# Patterns

Code to copy. `Customers` stands for your feature. The full example is the library's App Showcase:
https://github.com/RicardoZambon/ZLibraries/blob/main/libs/ui-examples/src/shared/showcase/app-showcase.stories.ts

Contents: [Setup](#setup) · [Routes](#routes) · [Dataset](#dataset) · [List view](#list-view) ·
[Filters](#filters) · [Data provider](#data-provider) · [Form view](#form-view) ·
[Catalog select](#catalog-select) · [Actions on a record](#actions-on-a-record) ·
[Permissions](#permissions) · [A list inside a record](#a-list-inside-a-record) · [Opening a page from code](#opening-a-page-from-code)

## Setup

`ng add @zambon-dev/ui` sets up the packages, styles, translations and grid configuration in a
standalone Angular 22 application. It prints what is left, which is the shell. Follow
[Getting started](https://raw.githubusercontent.com/RicardoZambon/ZLibraries/main/docs/guides/getting-started.md),
section "The full application shell".

An application on the old packages follows
[Migrating to @zambon-dev/ui](https://raw.githubusercontent.com/RicardoZambon/ZLibraries/main/docs/guides/migrating-to-ui.md).

The sidebar's menu tree usually comes from the backend. `getMenuFromUrl` gives a tab its title after a
reload. An HTTP request is fine as it is. Up to 1.22.1, a menu defined in the frontend has to answer
later than the call, because the tab is created after it. A version whose Save button has
`newAllowedActions` needs no `observeOn`:

```ts
public getMenuFromUrl(url: string): Observable<SidebarMenu> {
  const menu: SidebarMenu | undefined = MENUS.find((item: SidebarMenu) => item.url === url);
  return menu ? of(menu).pipe(observeOn(asyncScheduler)) : EMPTY;
}
```

The sign-in and refresh requests must not go through the token refresh:

```ts
JwtModule.forRoot({
  config: {
    allowedDomains: ['api.example.com'],
    disallowedRoutes: [`${apiBaseUrl}/Authentication/SignIn`, `${apiBaseUrl}/Authentication/RefreshToken`],
    tokenGetter,
  },
}),
```

## Routes

One segment per route. The list and `:id` are siblings. The first child of `:id` is where the record
opens.

```ts
export const customersRoutes: Routes = [
  {
    path: 'customers',
    children: [
      {
        path: '',
        component: DefaultTabViewComponent,
        data: { [FRAMEWORK_VIEW_TYPE]: FrameworkViewType.List },
        children: [{ path: '', component: CustomersListComponent }],
      },
      {
        path: ':id',
        component: DefaultDetailsTabViewComponent,
        data: {
          [FRAMEWORK_VIEW_TYPE]: FrameworkViewType.Details,
          dataProvider: () => new CustomersDataProvider(),
          defaultTitle: 'Customers-Details-Title-New',
        },
        children: [
          {
            path: '',
            component: CustomersFormComponent,
            data: { icon: 'fa-address-book', title: 'Button-Views-Details' },
          },
          // Auditable entities only. `controllerName` is the API controller's name.
          {
            path: 'audit',
            component: ServicesHistoryViewComponent,
            data: { controllerName: 'Customers', icon: 'fa-history', title: 'Button-Views-History' },
          },
        ],
      },
    ],
  },
];
```

`ServicesHistoryViewComponent` comes from `@zambon-dev/ui/shared`, the rest from
`@zambon-dev/ui/framework`. To let the user filter the history by author, add the users catalog to the
audit route. It needs the base URL, so resolve it instead of putting it in `data`:

```ts
resolve: { usersCatalogEndpoint: () => `${inject(APP_CONFIG).BASE_URL}/Users/Catalog` },
```

`allowedActions` on a view hides it from users without the right.

## Dataset

```ts
@Injectable()
export class CustomersDataset extends DataGridDataset {
  private readonly customersService: CustomersService = inject(CustomersService);

  public override columns: IGridColumn[] = [
    { field: 'name', headerName: 'Customers-Column-Name' },
    { field: 'createdOn', headerName: 'Customers-Column-CreatedOn', size: '9rem', type: 'date' },
    {
      badgeIntents: { [CustomerStatus.Active]: 'success', [CustomerStatus.Blocked]: 'danger' },
      enumValues: CUSTOMER_STATUS_KEYS,
      field: 'status',
      headerName: 'Customers-Column-Status',
      size: '8rem',
      type: 'badge',
    },
  ];

  public getData(parameters: IListParameters): Observable<IListResult<ICustomersList>> {
    return this.customersService.list(parameters);
  }

  // For the Export button. The base method throws.
  public override export(format: string, parameters: IListParameters): Observable<HttpResponse<Blob>> {
    return this.customersService.export(format, parameters);
  }
}
```

Send `parameters` to the API as they are: they hold the block, the filters, the sort and the search.
Each row needs an `id`. `getData` may return a plain array, but then the grid has no total.

## List view

```ts
@Component({
  selector: 'app-customers-list',
  imports: [
    ButtonDeleteComponent,
    ButtonExportComponent,
    ButtonNewComponent,
    ButtonOpenRecordComponent,
    ButtonRefreshComponent,
    CustomersFilterComponent,
    DataGridComponent,
    RibbonGroupComponent,
    TranslatePipe,
  ],
  providers: [{ provide: DataGridDataset, useClass: CustomersDataset }],
  template: `
    <ng-template #ribbon>
      <lib-ribbon-group [label]="'RibbonGroup-Entity' | translate">
        <framework-button-new [allowedActions]="['Customers-Insert']"></framework-button-new>
        <framework-button-open-record></framework-button-open-record>
        <framework-button-delete
          [action]="onDelete()"
          [allowedActions]="['Customers-Delete']"
          [disabled]="!hasRowsSelected"
        ></framework-button-delete>
      </lib-ribbon-group>
      <lib-ribbon-group [label]="'RibbonGroup-General' | translate">
        <app-customers-filter></app-customers-filter>
        <framework-button-refresh></framework-button-refresh>
        <framework-button-export fileBaseName="customers"></framework-button-export>
      </lib-ribbon-group>
    </ng-template>

    <lib-data-grid></lib-data-grid>
  `,
})
export class CustomersListComponent extends TabViewList<ICustomersList> {
  private readonly customersService: CustomersService = inject(CustomersService);

  protected onDelete(): Observable<void> {
    return this.customersService.delete(this.selectedItem?.id ?? 0);
  }
}
```

- `onDelete()` runs on every render, so it must return a **cold** observable, such as an `HttpClient`
  call. Never subscribe or change state in it.
- Keep the buttons and their order as they are here. See [the list view](showcase.md#list-view).
- Export offers Excel, PDF, CSV, XML and MHTML. When the backend writes only some of them, pass those:
  `[options]="[{ icon: 'fa-file-csv', id: 'csv', label: 'Button-Export-CSV' }]"`, from a field.
- A delete that the backend refuses shows its reason in the dialog when the error's body is a string.
- Offer only the buttons that lead somewhere. A list without a record page has no New or Open.
- A double click already opens the record, through the Open button. Do not add a handler.
- `allowedActions` values are the backend's action names. Take them from the application; leave the
  input out when there is no permission to check.

## Filters

One component per list, in the list's feature folder:

```ts
@Component({
  selector: 'app-customers-filter',
  imports: [
    ButtonFiltersComponent,
    CatalogSelectComponent,
    FormGroupComponent,
    FormInputGroupComponent,
    ReactiveFormsModule,
  ],
  template: `
    <framework-button-filters modalSize="xl" modalTitle="Customers-Filters-Title" [formGroup]="filterForm">
      <lib-form-group>
        <lib-form-input-group controlName="name" label="Customers-Field-Name" [maxLength]="200"></lib-form-input-group>
        <lib-catalog-select
          controlName="status"
          displayControlName="statusName"
          label="Customers-Field-Status"
          [entriesList]="statusEntries"
          [searchable]="false"
        ></lib-catalog-select>
      </lib-form-group>
    </framework-button-filters>
  `,
})
export class CustomersFilterComponent extends FiltersBase {
  protected readonly statusEntries: ICatalogOption<CustomerStatus>[] = customerStatusEntries();

  protected formSetup(): FormGroup {
    return this.formBuilder.group({ name: [null], status: [null], statusName: [null] });
  }
}
```

- `FiltersBase` is in `@zambon-dev/ui/shared`.
- The control names are the filter names the API reads. Display controls are not sent.
- Keep the filter in a group with at least one framework button, such as Refresh. The group sees
  only buttons in the page's own template, not one inside `app-customers-filter`, so a group that
  holds the filter alone stays hidden.
- Empty values are dropped, and so is `false`. Give a yes/no filter the values `'true'` and `'false'`.

## Data provider

```ts
@Injectable()
export class CustomersDataProvider extends DataProviderService<ICustomer> {
  private readonly customersService: CustomersService = inject(CustomersService);

  public getTitle(entity: ICustomer): string {
    return entity?.name ?? '';
  }

  public saveModel(model: Omit<ICustomer, 'id'>): Observable<ICustomer> {
    return this.hasEntityID ? this.customersService.update(this.entityID!, model) : this.customersService.create(model);
  }

  protected loadModel(entityID?: number): Observable<ICustomer | null> {
    return entityID ? this.customersService.get(entityID) : of(null);
  }
}
```

- Test `hasEntityID`. For a new record `entityID` is `NaN`, which `??` lets through.
- `saveModel` must answer the saved record **with its `id`**. The tab's URL comes from it. When the
  API answers with nothing, load the record again with `switchMap`.

## Form view

```ts
@Component({
  selector: 'app-customers-form',
  imports: [
    ButtonEditComponent,
    ButtonNewComponent,
    ButtonSaveComponent,
    CatalogSelectComponent,
    FormGroupComponent,
    FormInputGroupComponent,
    GroupAccordionComponent,
    GroupScrollSpyComponent,
    ReactiveFormsModule,
    RibbonGroupComponent,
    TranslatePipe,
  ],
  providers: [{ provide: FormService }],
  template: `
    <ng-template #ribbon>
      <lib-ribbon-group [label]="'RibbonGroup-Entity' | translate">
        <framework-button-new [allowedActions]="['Customers-Insert']"></framework-button-new>
        <framework-button-edit [allowedActions]="['Customers-Update']"></framework-button-edit>
        <framework-button-save></framework-button-save>
      </lib-ribbon-group>
    </ng-template>

    <lib-group-scroll-spy>
      <form ngNoForm [formGroup]="dataForm">
        <lib-group-accordion [label]="'Customers-Section-Details' | translate">
          <lib-form-group label="Customers-FormGroup-General">
            <lib-form-input-group
              controlName="name"
              label="Customers-Field-Name"
              [maxLength]="200"
              [validations]="{ required: 'Customers-Validations-Name-Required' }"
            ></lib-form-input-group>
            <lib-form-input-group controlName="isActive" label="Customers-Field-IsActive" type="checkbox">
            </lib-form-input-group>
          </lib-form-group>
        </lib-group-accordion>
      </form>
    </lib-group-scroll-spy>
  `,
})
export class CustomersFormComponent extends FormView<ICustomer> {
  protected formSetup(): FormGroup {
    return this.formBuilder.group({
      isActive: [true, { nonNullable: true }],
      name: [null, Validators.required],
    });
  }
}
```

- `FormService` is provided here, on the form view.
- The form opens read-only for a saved record. Do not disable fields yourself to get that, and do not
  call `beginEdit()` to skip it: the Edit button would still say Edit.
- There is no Delete and no Undo here. Delete is on the list, and Edit turns into Cancel. See
  [the details view](showcase.md#details-view).
- A custom field in the `template` of `lib-form-input-group` must show text in view mode. It reads
  `FormService.isEditMode`, which is a signal inside.
- Save sends the form's raw value. Only fields with a control are sent; a value the API needs back,
  such as a row version, needs a control without a field.
- Only the errors named in `validations` show a text. The others turn the field red without a word. A
  number field reports `numberInvalid`, and `min` and `max` from its own inputs, so it needs no
  `Validators.min`.
- Every form is in `lib-group-scroll-spy`, with its parts in `lib-group-accordion`s, also when there is
  only one. Their `label` is not translated for you. A group placed directly in an accordion gets
  its column by itself.

## Catalog select

Fixed entries live beside the enum, once, and are used by the form, the filter and the grid:

```ts
// shared/catalog-option.ts
export interface ICatalogOption<TValue extends number | string> {
  display: Observable<string>;
  value: TValue;
}

// customer-status.ts
export enum CustomerStatus {
  Active = 1,
  Blocked = 2,
}

export const CUSTOMER_STATUS_KEYS: Record<CustomerStatus, string> = {
  [CustomerStatus.Active]: 'Customers-Status-Active',
  [CustomerStatus.Blocked]: 'Customers-Status-Blocked',
};

/** Call it in an injection context, such as a field initializer. */
export function customerStatusEntries(): ICatalogOption<CustomerStatus>[] {
  const translate: TranslateService = inject(TranslateService);
  return Object.entries(CUSTOMER_STATUS_KEYS).map(([value, key]: [string, string]) => ({
    display: translate.get(key),
    value: Number(value) as CustomerStatus,
  }));
}
```

The display is an observable because the component shows it as given and does not translate it. An
entry's `value` must have the type the API sends: `1` does not match `'1'`.

```html
<!-- Fixed set -->
<lib-catalog-select
  controlName="status"
  displayControlName="statusName"
  label="Customers-Field-Status"
  [entriesList]="statusEntries"
  [searchable]="false"
></lib-catalog-select>

<!-- Records from the backend -->
<lib-catalog-select
  controlName="salespersonID"
  displayControlName="salespersonName"
  label="Customers-Field-Salesperson"
  [searchEndpoint]="usersCatalogEndpoint"
></lib-catalog-select>
```

```ts
protected readonly usersCatalogEndpoint: string = `${inject(APP_CONFIG).BASE_URL}/Users/Catalog`;
```

- Declare both controls in `formSetup()`.
- An endpoint catalog shows `salespersonName` from the record. If the API returns only the ID, the
  field opens empty: report it as a backend gap.
- The endpoint receives `POST { maxResults, criteria, filters }` and answers
  `{ entries: [{ value, display }], shouldUseCriteria }`. An existing `GET` lookup does not match
  this contract. Report the gap. Until it closes, load a small, bounded lookup through a service
  into `[entriesList]`, and list it as an open item.
- Save sends the display control as well. Drop it in the data provider's `saveModel`, so that the API
  keeps getting what it expects: `const { statusName, ...payload } = model;`

## Actions on a record

`framework-button-delete` and `framework-button-confirm` inject `DataGridDataset`. On a form page
there is none, and the page fails with a `NullInjectorError`. There, use a `framework-button` and a
`framework-confirm-modal`:

```html
<ng-template #ribbon>
  <!-- the entity group -->
  <lib-ribbon-group [label]="'Customers-RibbonGroup-Workflow' | translate">
    <framework-button
      icon="fa-ban"
      label="Customers-Button-Block"
      [allowedActions]="['Customers-Block']"
      [disabled]="!hasEntityID"
      (action)="confirm.toggleModal()"
    ></framework-button>
  </lib-ribbon-group>
</ng-template>

<form ngNoForm [formGroup]="dataForm">...</form>

<framework-confirm-modal #confirm message="Customers-Block-Message" title="Customers-Block-Title">
  <div footer>
    <lib-button intent="danger" [loading]="confirm.isLoading()" (click)="onBlock(confirm)">
      {{ 'Customers-Button-Block' | translate }}
    </lib-button>
  </div>
</framework-confirm-modal>
```

```ts
protected onBlock(confirm: ConfirmModalComponent): void {
  confirm.beginLoading();
  this.customersService.block(this.dataProvider!.entityID!).subscribe({
    error: (error: HttpErrorResponse) => confirm.setErrorMessage(error),
    next: (customer: ICustomer) => {
      confirm.finishLoading(true);
      this.dataProvider!.updateModel(customer);
    },
  });
}
```

- Put the modal **outside** the form. Inside it, opening the modal resets the form.
- Finish with `updateModel()` and the record the API answers. That refreshes the form, the title, the
  child lists and the Views menu.
- An action that takes the record away ends with `tabService.navigateBackOrCloseActiveTab()` instead.
  A plain delete is not one of these: it is on the list.
- `framework-button` here is `ButtonComponent` from `@zambon-dev/ui/framework`, and `lib-button` is
  `ButtonComponent` from `@zambon-dev/ui/library`. Alias one of them when you import both.

## Permissions

`allowedActions` shows the button when the user has **any** of the actions. When an old check needed
all of several, keep that check in the page and use it in `[disabled]`, or ask for one action that
means both.

"Save & New" creates a record, so it needs the same right as New. When the installed types have
`newAllowedActions` on the Save button (after 1.22.1), use it:

```html
<framework-button-save [newAllowedActions]="['Customers-Insert']"></framework-button-save>
```

In 1.22.1 and before, pass the options yourself:

```ts
// <framework-button-save [options]="saveOptions"></framework-button-save>
protected readonly saveOptions: IRibbonButtonOption[] = [
  { icon: 'fa-save', id: 'save', label: 'Button-Save' },
  { icon: 'fa-save', id: 'save-and-close', label: 'Button-Save-And-Close' },
  { allowedActions: ['Customers-Insert'], icon: 'fa-save', id: 'save-and-new', label: 'Button-Save-And-New' },
];
```

## A list inside a record

**As a view of its own**, when the list stands alone, such as a customer's payments. A child route of
`:id`, with its buttons in the ribbon:

```ts
{
  path: 'payments',
  component: CustomersPaymentsComponent,
  data: { icon: 'fa-file-invoice-dollar', title: 'Customers-Views-Payments' },
},
```

The class extends `ListView<ICustomer, IPaymentsList>`, and is otherwise a list view. The dataset
reads the record's ID from `this.parentEntityId`. Set `[lazyLoadRows]="true"` on the grid, so that it
waits for that ID.

New and Open do not fit there as they are. `framework-button-new` in a details tab always starts a new
record of the **parent**. To open a child record that has its own page, give
`framework-button-open-record` the `rootPath` of that page, such as `rootPath="/payments"`.

**As a section of the form**, when the rows are part of the record, such as addresses. The class
extends `ChildList<ICustomer>`:

```html
<lib-data-grid [lazyLoadRows]="true" [showButtons]="true">
  <ng-container buttons>
    <framework-button-edit iconSize="small" [modal]="multiEditor"></framework-button-edit>
    <framework-button-refresh iconSize="small" [disabled]="loading"></framework-button-refresh>
  </ng-container>
</lib-data-grid>

<app-customer-addresses-editor #multiEditor (savedChanges)="dataGridDataset.refresh()"></app-customer-addresses-editor>
```

The editor extends `MultiEditorModal` and wraps `lib-multi-editor`, to edit the rows, or extends
`MultiSelectModal` and wraps `lib-multi-select`, to pick existing records. Copy the wiring from the
App Showcase: customer addresses for the multi-editor, customer units for the multi-select. In the form, put the child list in an `@if (hasEntityID)`: a
new record has nothing to attach rows to.

## Opening a page from code

```ts
private readonly tabService: TabService = inject(TabService);

// A related record, on top of the current tab.
protected openInvoice(id: number): void {
  const url = `/finance/invoices/${id}`;
  this.tabService.navigateCurrentTab(new Tab({ entityBaseUrl: url, url }));
}

// Another page, in a tab of its own.
protected openCustomers(): void {
  this.tabService.openTab(new Tab({ isTitleLoading: false, title: 'Menus-Customers', url: '/sales/customers' }));
}
```

Without `isTitleLoading: false` and a title, the tab of a page that is not a record keeps a spinner.
