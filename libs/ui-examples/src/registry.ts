import { Type } from '@angular/core';

export interface ExampleEntry {
  /** Stable kebab-case id, unique, e.g. 'button-intents'. Used in docs Markdown and URLs. */
  id: string;
  /** Short human title, e.g. 'Intents'. */
  title: string;
  /** One sentence shown under the title. */
  description: string;
  /** Lazy-loads the component class. */
  load: () => Promise<Type<unknown>>;
  /** Repo-relative paths of the source files to show as code tabs, first is the main one. */
  files: string[];
}

const ROOT = 'libs/ui-examples/src/examples';

/** The repo-relative path of an example file, from its path under `src/examples`. */
const file = (path: string): string => `${ROOT}/${path}`;

export const EXAMPLES: readonly ExampleEntry[] = [
  // Button
  {
    id: 'button-overview',
    title: 'Overview',
    description: 'A primary button with an icon and a label.',
    load: () => import('./examples/button/button-overview.example').then((m) => m.ButtonOverviewExample),
    files: [file('button/button-overview.example.ts')],
  },
  {
    id: 'button-intents',
    title: 'Intents',
    description: 'An intent says what the button is for; the theme picks the colour.',
    load: () => import('./examples/button/button-intents.example').then((m) => m.ButtonIntentsExample),
    files: [file('button/button-intents.example.ts')],
  },
  {
    id: 'button-states',
    title: 'States',
    description: 'Loading, success, error and disabled, next to an idle button.',
    load: () => import('./examples/button/button-states.example').then((m) => m.ButtonStatesExample),
    files: [file('button/button-states.example.ts')],
  },
  {
    id: 'button-icon-only',
    title: 'Icon only',
    description: 'Without text the button stays square. Give it an accessible name with ariaLabel.',
    load: () => import('./examples/button/button-icon-only.example').then((m) => m.ButtonIconOnlyExample),
    files: [file('button/button-icon-only.example.ts')],
  },
  {
    id: 'button-full-width',
    title: 'Full width',
    description: 'With fullWidth the button stretches across its container.',
    load: () => import('./examples/button/button-full-width.example').then((m) => m.ButtonFullWidthExample),
    files: [file('button/button-full-width.example.ts')],
  },
  {
    id: 'button-menu-trigger',
    title: 'Menu trigger',
    description: 'A button that opens a menu, with aria-haspopup, aria-expanded and focus() on close.',
    load: () => import('./examples/button/button-menu-trigger.example').then((m) => m.ButtonMenuTriggerExample),
    files: [file('button/button-menu-trigger.example.ts')],
  },

  // Badge
  {
    id: 'badge-intents',
    title: 'Intents',
    description: 'The six intents, plain and with a dot. The intent says what the status means.',
    load: () => import('./examples/badge/badge-intents.example').then((m) => m.BadgeIntentsExample),
    files: [file('badge/badge-intents.example.ts')],
  },
  {
    id: 'badge-in-rows',
    title: 'In a grid',
    description: 'A status column in a list of rows, each badge with an icon.',
    load: () => import('./examples/badge/badge-in-rows.example').then((m) => m.BadgeInRowsExample),
    files: [file('badge/badge-in-rows.example.ts')],
  },

  // Data grid
  {
    id: 'data-grid-overview',
    title: 'Orders screen',
    description:
      '500 orders a block at a time, with ribbon actions, a filter, search, typed columns, row actions, multi-select and column settings.',
    load: () => import('./examples/data-grid/data-grid-overview.example').then((m) => m.DataGridOverviewExample),
    files: [file('data-grid/data-grid-overview.example.ts'), file('data-grid/demo-orders.ts')],
  },
  {
    id: 'data-grid-basic',
    title: 'Basic grid',
    description: '500 orders from a dataset that defines the columns and loads the rows a block at a time.',
    load: () => import('./examples/data-grid/data-grid-basic.example').then((m) => m.DataGridBasicExample),
    files: [file('data-grid/data-grid-basic.example.ts')],
  },
  {
    id: 'data-grid-toolbar',
    title: 'Toolbar',
    description: 'Small ribbon buttons in the slot above the rows, for a grid that is a part of a page.',
    load: () => import('./examples/data-grid/data-grid-toolbar.example').then((m) => m.DataGridToolbarExample),
    files: [file('data-grid/data-grid-toolbar.example.ts')],
  },
  {
    id: 'data-grid-child-list',
    title: 'Child list',
    description: 'The orders of one customer in a shorter grid that waits for its parent, with its own actions.',
    load: () => import('./examples/data-grid/data-grid-child-list.example').then((m) => m.DataGridChildListExample),
    files: [file('data-grid/data-grid-child-list.example.ts')],
  },
  {
    id: 'data-grid-load-failure',
    title: 'Load failure',
    description: 'The first load fails and the grid says so. Try again loads the rows; one has no customer.',
    load: () => import('./examples/data-grid/data-grid-load-failure.example').then((m) => m.DataGridLoadFailureExample),
    files: [file('data-grid/data-grid-load-failure.example.ts')],
  },
  {
    id: 'data-grid-multi-select',
    title: 'Multi-select',
    description: 'Row selection with checkboxes, over taller rows with a two-line customer cell.',
    load: () => import('./examples/data-grid/data-grid-multi-select.example').then((m) => m.DataGridMultiSelectExample),
    files: [file('data-grid/data-grid-multi-select.example.ts')],
  },
  {
    id: 'data-grid-typed-columns',
    title: 'Column types',
    description: 'Amounts, dates, a check and a badge in the application language, with the record total below.',
    load: () =>
      import('./examples/data-grid/data-grid-typed-columns.example').then((m) => m.DataGridTypedColumnsExample),
    files: [file('data-grid/data-grid-typed-columns.example.ts')],
  },
  {
    id: 'data-grid-row-actions',
    title: 'Row actions and select all',
    description: 'Edit and delete buttons in each row, select all in the header, and a double click.',
    load: () => import('./examples/data-grid/data-grid-row-actions.example').then((m) => m.DataGridRowActionsExample),
    files: [file('data-grid/data-grid-row-actions.example.ts')],
  },
  {
    id: 'data-grid-keyboard',
    title: 'Keyboard',
    description: 'Tab into the grid, move with the arrows, Home, End and the page keys, and open a row with Enter.',
    load: () => import('./examples/data-grid/data-grid-keyboard.example').then((m) => m.DataGridKeyboardExample),
    files: [file('data-grid/data-grid-keyboard.example.ts')],
  },
  {
    id: 'data-grid-column-settings',
    title: 'Column settings',
    description: 'Hide and show columns, resize them, and keep both in localStorage.',
    load: () =>
      import('./examples/data-grid/data-grid-column-settings.example').then((m) => m.DataGridColumnSettingsExample),
    files: [file('data-grid/data-grid-column-settings.example.ts')],
  },
  {
    id: 'data-grid-density-and-copy',
    title: 'Density and copy',
    description: 'A compact grid with a pinned first column, and Ctrl+C to copy the selected rows.',
    load: () =>
      import('./examples/data-grid/data-grid-density-and-copy.example').then((m) => m.DataGridDensityAndCopyExample),
    files: [file('data-grid/data-grid-density-and-copy.example.ts')],
  },
  {
    id: 'data-grid-sorting-and-search',
    title: 'Sorting and quick search',
    description: 'Click a heading to sort and type in the search box; the grid sends both to the API.',
    load: () =>
      import('./examples/data-grid/data-grid-sorting-and-search.example').then(
        (m) => m.DataGridSortingAndSearchExample,
      ),
    files: [file('data-grid/data-grid-sorting-and-search.example.ts')],
  },
  {
    id: 'data-grid-filtering',
    title: 'Filtering',
    description:
      'The Filter button in the ribbon opens the fields and reloads the grid. The total follows the filters.',
    load: () => import('./examples/data-grid/data-grid-filtering.example').then((m) => m.DataGridFilteringExample),
    files: [file('data-grid/data-grid-filtering.example.ts')],
  },
  {
    id: 'data-grid-large-data',
    title: 'Large data',
    description: '10,000 orders behind a slow API, loaded a block at a time as you scroll.',
    load: () => import('./examples/data-grid/data-grid-large-data.example').then((m) => m.DataGridLargeDataExample),
    files: [file('data-grid/data-grid-large-data.example.ts')],
  },
  {
    id: 'data-grid-editing-rows',
    title: 'Changing rows in place',
    description: 'Add, update and remove rows after a save, without reloading the grid.',
    load: () => import('./examples/data-grid/data-grid-editing-rows.example').then((m) => m.DataGridEditingRowsExample),
    files: [file('data-grid/data-grid-editing-rows.example.ts')],
  },
  {
    id: 'data-grid-loading-and-empty',
    title: 'Loading and empty',
    description: 'The text while a slow load runs, and the message when it returns nothing.',
    load: () =>
      import('./examples/data-grid/data-grid-loading-and-empty.example').then((m) => m.DataGridLoadingAndEmptyExample),
    files: [file('data-grid/data-grid-loading-and-empty.example.ts')],
  },
  {
    id: 'data-grid-custom-cells',
    title: 'Custom cells',
    description: 'Cell templates for the customer, the quantity and the payment, and a class on the total.',
    load: () => import('./examples/data-grid/data-grid-custom-cells.example').then((m) => m.DataGridCustomCellsExample),
    files: [file('data-grid/data-grid-custom-cells.example.ts')],
  },

  // Catalog select
  {
    id: 'catalog-select-basic',
    title: 'Static list',
    description: 'A searchable pick list over a fixed list of entries.',
    load: () =>
      import('./examples/catalog-select/catalog-select-basic.example').then((m) => m.CatalogSelectBasicExample),
    files: [file('catalog-select/catalog-select-basic.example.ts')],
  },
  {
    id: 'catalog-select-enum',
    title: 'Enum values',
    description: 'Entries with string values, starting with one already chosen.',
    load: () => import('./examples/catalog-select/catalog-select-enum.example').then((m) => m.CatalogSelectEnumExample),
    files: [file('catalog-select/catalog-select-enum.example.ts')],
  },
  {
    id: 'catalog-select-remote',
    title: 'Remote search',
    description: 'Entries searched on an API endpoint, with filters sent along.',
    load: () =>
      import('./examples/catalog-select/catalog-select-remote.example').then((m) => m.CatalogSelectRemoteExample),
    files: [file('catalog-select/catalog-select-remote.example.ts')],
  },
  {
    id: 'catalog-select-short-list',
    title: 'Short list without search',
    description: 'With searchable off, the field is a plain picker that takes no typing.',
    load: () =>
      import('./examples/catalog-select/catalog-select-short-list.example').then(
        (m) => m.CatalogSelectShortListExample,
      ),
    files: [file('catalog-select/catalog-select-short-list.example.ts')],
  },

  // Form group
  {
    id: 'form-group-overview',
    title: 'Overview',
    description: 'A titled group of fields inside a reactive form.',
    load: () => import('./examples/form-group/form-group-overview.example').then((m) => m.FormGroupOverviewExample),
    files: [file('form-group/form-group-overview.example.ts')],
  },

  // Form input group
  {
    id: 'form-input-group-basic',
    title: 'Basic field',
    description: 'One labelled field bound to a control by name.',
    load: () =>
      import('./examples/form-input-group/form-input-group-basic.example').then((m) => m.FormInputGroupBasicExample),
    files: [file('form-input-group/form-input-group-basic.example.ts')],
  },
  {
    id: 'form-input-group-types',
    title: 'Field types',
    description: 'Text, date, number, checkbox, textarea and date-time fields.',
    load: () =>
      import('./examples/form-input-group/form-input-group-types.example').then((m) => m.FormInputGroupTypesExample),
    files: [file('form-input-group/form-input-group-types.example.ts')],
  },
  {
    id: 'form-input-group-validation',
    title: 'Validation messages',
    description: 'Each validator error key maps to the message shown under the field.',
    load: () =>
      import('./examples/form-input-group/form-input-group-validation.example').then(
        (m) => m.FormInputGroupValidationExample,
      ),
    files: [file('form-input-group/form-input-group-validation.example.ts')],
  },
  {
    id: 'form-input-group-standalone',
    title: 'Standalone use',
    description: 'A sign-in form with [formControl] and [(ngModel)], outside any form view.',
    load: () =>
      import('./examples/form-input-group/form-input-group-standalone.example').then(
        (m) => m.FormInputGroupStandaloneExample,
      ),
    files: [file('form-input-group/form-input-group-standalone.example.ts')],
  },

  // Form input
  {
    id: 'form-input-basic',
    title: 'Bare inputs',
    description: 'Text, number, date and textarea inputs in a layout of your own.',
    load: () => import('./examples/form-input/form-input-basic.example').then((m) => m.FormInputBasicExample),
    files: [file('form-input/form-input-basic.example.ts')],
  },

  // Date input
  {
    id: 'date-input-overview',
    title: 'Overview',
    description: 'A date field in the application language. Type a date or pick one from the calendar.',
    load: () => import('./examples/date-input/date-input-overview.example').then((m) => m.DateInputOverviewExample),
    files: [file('date-input/date-input-overview.example.ts')],
  },
  {
    id: 'date-input-datetime',
    title: 'Date and time',
    description: 'A date and a time, held as a local yyyy-MM-ddTHH:mm string.',
    load: () => import('./examples/date-input/date-input-datetime.example').then((m) => m.DateInputDatetimeExample),
    files: [file('date-input/date-input-datetime.example.ts')],
  },
  {
    id: 'date-input-validation',
    title: 'Min, max and messages',
    description: 'Limits that disable calendar days, with messages for dateMin, dateMax and dateInvalid.',
    load: () => import('./examples/date-input/date-input-validation.example').then((m) => m.DateInputValidationExample),
    files: [file('date-input/date-input-validation.example.ts')],
  },
  {
    id: 'date-input-range',
    title: 'Date range',
    description: "Two fields, where the end's min is the start's value.",
    load: () => import('./examples/date-input/date-input-range.example').then((m) => m.DateInputRangeExample),
    files: [file('date-input/date-input-range.example.ts')],
  },
  {
    id: 'date-input-language',
    title: 'Language switch',
    description: 'The same date and amount in English and in Portuguese. The form values do not change.',
    load: () => import('./examples/date-input/date-input-language.example').then((m) => m.DateInputLanguageExample),
    files: [file('date-input/date-input-language.example.ts')],
  },

  // Number input
  {
    id: 'number-input-overview',
    title: 'Overview',
    description: 'An integer field and a field with three decimals and a unit.',
    load: () =>
      import('./examples/number-input/number-input-overview.example').then((m) => m.NumberInputOverviewExample),
    files: [file('number-input/number-input-overview.example.ts')],
  },
  {
    id: 'number-input-currency',
    title: 'Currency',
    description: "The currency's symbol and decimals, on the side the language puts them.",
    load: () =>
      import('./examples/number-input/number-input-currency.example').then((m) => m.NumberInputCurrencyExample),
    files: [file('number-input/number-input-currency.example.ts')],
  },
  {
    id: 'number-input-percent',
    title: 'Percent with limits',
    description: 'A % suffix with min and max, and their messages.',
    load: () => import('./examples/number-input/number-input-percent.example').then((m) => m.NumberInputPercentExample),
    files: [file('number-input/number-input-percent.example.ts')],
  },

  // Group accordion
  {
    id: 'group-accordion-overview',
    title: 'Overview',
    description: 'A section that folds away when its header is clicked.',
    load: () =>
      import('./examples/group-accordion/group-accordion-overview.example').then(
        (m) => m.GroupAccordionOverviewExample,
      ),
    files: [file('group-accordion/group-accordion-overview.example.ts')],
  },
  {
    id: 'group-accordion-columns',
    title: 'Columns',
    description: 'Field groups in columns that follow the accordion width: one, two from 636px, three from 960px.',
    load: () =>
      import('./examples/group-accordion/group-accordion-columns.example').then((m) => m.GroupAccordionColumnsExample),
    files: [file('group-accordion/group-accordion-columns.example.ts')],
  },

  // Group container
  {
    id: 'group-container-overview',
    title: 'Overview',
    description: 'A titled panel with collapsible sections and a strip that follows the one in view.',
    load: () =>
      import('./examples/group-container/group-container-overview.example').then(
        (m) => m.GroupContainerOverviewExample,
      ),
    files: [file('group-container/group-container-overview.example.ts')],
  },
  {
    id: 'group-container-loading',
    title: 'Loading title',
    description: 'Without a title, the title bar shows a spinner.',
    load: () =>
      import('./examples/group-container/group-container-loading.example').then((m) => m.GroupContainerLoadingExample),
    files: [file('group-container/group-container-loading.example.ts')],
  },

  // Group scroll spy
  {
    id: 'group-scroll-spy-basic',
    title: 'Basic',
    description: 'Links to each section; the one in view is highlighted.',
    load: () =>
      import('./examples/group-scroll-spy/group-scroll-spy-basic.example').then((m) => m.GroupScrollSpyBasicExample),
    files: [file('group-scroll-spy/group-scroll-spy-basic.example.ts')],
  },

  // Modal
  {
    id: 'modal-basic',
    title: 'Basic modal',
    description: 'Open and close a modal through a template reference.',
    load: () => import('./examples/modal/modal-basic.example').then((m) => m.ModalBasicExample),
    files: [file('modal/modal-basic.example.ts')],
  },
  {
    id: 'modal-top-confirmation',
    title: 'Top confirmation',
    description: 'A confirmation for an action that cannot be undone, at the top of the screen.',
    load: () => import('./examples/modal/modal-top-confirmation.example').then((m) => m.ModalTopConfirmationExample),
    files: [file('modal/modal-top-confirmation.example.ts')],
  },
  {
    id: 'modal-stacked',
    title: 'Modal over a modal',
    description: 'Open a second modal over the first, whose long content scrolls.',
    load: () => import('./examples/modal/modal-stacked.example').then((m) => m.ModalStackedExample),
    files: [file('modal/modal-stacked.example.ts')],
  },
  {
    id: 'modal-error',
    title: 'Error message',
    description: 'An error with no footer actions; the close button is the only way out.',
    load: () => import('./examples/modal/modal-error.example').then((m) => m.ModalErrorExample),
    files: [file('modal/modal-error.example.ts')],
  },

  // Multi editor
  {
    id: 'multi-editor-basic',
    title: 'Basic editor',
    description: 'Edit many rows in one modal and save them in one batch.',
    load: () => import('./examples/multi-editor/multi-editor-basic.example').then((m) => m.MultiEditorBasicExample),
    files: [file('multi-editor/multi-editor-basic.example.ts')],
  },
  {
    id: 'multi-editor-pricing',
    title: 'Pricing table',
    description: 'A wider editor with a catalog, bounded numbers and dates.',
    load: () => import('./examples/multi-editor/multi-editor-pricing.example').then((m) => m.MultiEditorPricingExample),
    files: [file('multi-editor/multi-editor-pricing.example.ts')],
  },

  // Multi select
  {
    id: 'multi-select-basic',
    title: 'Basic selector',
    description: 'A modal to add records to a selection or remove them from it.',
    load: () => import('./examples/multi-select/multi-select-basic.example').then((m) => m.MultiSelectBasicExample),
    files: [file('multi-select/multi-select-basic.example.ts')],
  },

  // Ribbon
  {
    id: 'ribbon-overview',
    title: 'Overview',
    description: 'A toolbar of labelled groups, with disabled, busy and menu buttons.',
    load: () => import('./examples/ribbon/ribbon-overview.example').then((m) => m.RibbonOverviewExample),
    files: [file('ribbon/ribbon-overview.example.ts'), file('ribbon/ribbon-item.component.ts')],
  },
  {
    id: 'ribbon-content-sized-parent',
    title: 'Content-sized parent',
    description: 'What not to do: in a parent that sizes to its content, the ribbon collapses.',
    load: () =>
      import('./examples/ribbon/ribbon-content-sized-parent.example').then((m) => m.RibbonContentSizedParentExample),
    files: [file('ribbon/ribbon-content-sized-parent.example.ts'), file('ribbon/ribbon-item.component.ts')],
  },

  // Search action
  {
    id: 'search-action-overview',
    title: 'In a toolbar',
    description: 'Records, actions and recent items in groups. Type > for actions; Ctrl+K or / focuses the field.',
    load: () =>
      import('./examples/search-action/search-action-overview.example').then((m) => m.SearchActionOverviewExample),
    files: [file('search-action/search-action-overview.example.ts'), file('search-action/search-action-data.ts')],
  },
  {
    id: 'search-action-async',
    title: 'Results from a server',
    description: 'Local actions show at once; the records group shows placeholders until the server answers.',
    load: () => import('./examples/search-action/search-action-async.example').then((m) => m.SearchActionAsyncExample),
    files: [file('search-action/search-action-async.example.ts'), file('search-action/search-action-data.ts')],
  },
  {
    id: 'search-action-custom',
    title: 'Custom rows and texts',
    description: 'An item template, a no-results block of your own and translated labels.',
    load: () =>
      import('./examples/search-action/search-action-custom.example').then((m) => m.SearchActionCustomExample),
    files: [file('search-action/search-action-custom.example.ts'), file('search-action/search-action-data.ts')],
  },

  // Sidebar
  {
    id: 'sidebar-overview',
    title: 'Overview',
    description: 'A small menu in two regions, loaded through a sidebar service.',
    load: () => import('./examples/sidebar/sidebar-overview.example').then((m) => m.SidebarOverviewExample),
    files: [file('sidebar/sidebar-overview.example.ts')],
  },
  {
    id: 'sidebar-external-toggle',
    title: 'Your own menu button',
    description: 'The sidebar handle hidden, and a toolbar button that collapses the sidebar instead.',
    load: () =>
      import('./examples/sidebar/sidebar-external-toggle.example').then((m) => m.SidebarExternalToggleExample),
    files: [file('sidebar/sidebar-external-toggle.example.ts')],
  },

  // Skeleton
  {
    id: 'skeleton-shapes',
    title: 'Shapes',
    description: 'Lines of text, a block and a circle, at default and custom sizes.',
    load: () => import('./examples/skeleton/skeleton-shapes.example').then((m) => m.SkeletonShapesExample),
    files: [file('skeleton/skeleton-shapes.example.ts')],
  },
  {
    id: 'skeleton-card',
    title: 'Card placeholder',
    description: 'A card placeholder built from skeletons. The card carries aria-busy while it loads.',
    load: () => import('./examples/skeleton/skeleton-card.example').then((m) => m.SkeletonCardExample),
    files: [file('skeleton/skeleton-card.example.ts')],
  },

  // Tooltip
  {
    id: 'tooltip-overview',
    title: 'Overview',
    description: 'Hints on icon-only buttons. Each button still has its own ariaLabel.',
    load: () => import('./examples/tooltip/tooltip-overview.example').then((m) => m.TooltipOverviewExample),
    files: [file('tooltip/tooltip-overview.example.ts')],
  },
  {
    id: 'tooltip-positions',
    title: 'Positions',
    description: 'The four preferred sides. The tooltip flips when there is no room.',
    load: () => import('./examples/tooltip/tooltip-positions.example').then((m) => m.TooltipPositionsExample),
    files: [file('tooltip/tooltip-positions.example.ts')],
  },
  {
    id: 'tooltip-translation',
    title: 'Translation key',
    description: 'A translation key as the hint, with tooltipDisabled and tooltipDelay.',
    load: () => import('./examples/tooltip/tooltip-translation.example').then((m) => m.TooltipTranslationExample),
    files: [file('tooltip/tooltip-translation.example.ts')],
  },

  // Framework buttons
  {
    id: 'framework-buttons-ribbon',
    title: 'Ribbon buttons',
    description: 'The ready-made record, workflow and view buttons in a ribbon.',
    load: () =>
      import('./examples/framework-buttons/framework-buttons-ribbon.example').then(
        (m) => m.FrameworkButtonsRibbonExample,
      ),
    files: [file('framework-buttons/framework-buttons-ribbon.example.ts')],
  },
  {
    id: 'framework-buttons-states',
    title: 'Busy and disabled',
    description: 'A framework button that is busy, and one that is disabled.',
    load: () =>
      import('./examples/framework-buttons/framework-buttons-states.example').then(
        (m) => m.FrameworkButtonsStatesExample,
      ),
    files: [file('framework-buttons/framework-buttons-states.example.ts')],
  },

  // Framework modals
  {
    id: 'confirm-modal-basic',
    title: 'Confirm modal',
    description: 'A question with an icon, and your own confirm button.',
    load: () =>
      import('./examples/framework-modals/confirm-modal-basic.example').then((m) => m.ConfirmModalBasicExample),
    files: [file('framework-modals/confirm-modal-basic.example.ts')],
  },
  {
    id: 'error-modal-basic',
    title: 'Error modal',
    description: 'An error message passed in when the modal opens.',
    load: () => import('./examples/framework-modals/error-modal-basic.example').then((m) => m.ErrorModalBasicExample),
    files: [file('framework-modals/error-modal-basic.example.ts')],
  },

  // File upload
  {
    id: 'file-upload-basic',
    title: 'One file',
    description: 'A single required PDF file. A file of another type is left out, with the reason.',
    load: () => import('./examples/file-upload/file-upload-basic.example').then((m) => m.FileUploadBasicExample),
    files: [file('file-upload/file-upload-basic.example.ts')],
  },
  {
    id: 'file-upload-multiple',
    title: 'Several files with limits',
    description: 'Up to three images or PDFs of 1 MB each. The field says which file broke which limit.',
    load: () => import('./examples/file-upload/file-upload-multiple.example').then((m) => m.FileUploadMultipleExample),
    files: [file('file-upload/file-upload-multiple.example.ts')],
  },
  {
    id: 'file-upload-progress',
    title: 'Upload progress',
    description: 'You upload on filesAdded and pass the progress back per file name.',
    load: () => import('./examples/file-upload/file-upload-progress.example').then((m) => m.FileUploadProgressExample),
    files: [file('file-upload/file-upload-progress.example.ts')],
  },

  // Toast
  {
    id: 'toast-intents',
    title: 'Intents',
    description: 'Success, info and warning close after five seconds. An error stays until closed.',
    load: () => import('./examples/toast/toast-intents.example').then((m) => m.ToastIntentsExample),
    files: [file('toast/toast-intents.example.ts')],
  },
  {
    id: 'toast-persistent',
    title: 'Persistent error',
    description: 'An error with a title, closed by the user or from code with its id.',
    load: () => import('./examples/toast/toast-persistent.example').then((m) => m.ToastPersistentExample),
    files: [file('toast/toast-persistent.example.ts')],
  },
  {
    id: 'toast-params',
    title: 'Message with params',
    description: 'The message is a translation key, and params fills its placeholders.',
    load: () => import('./examples/toast/toast-params.example').then((m) => m.ToastParamsExample),
    files: [file('toast/toast-params.example.ts')],
  },

  // Tabs
  {
    id: 'tabs-breadcrumbs',
    title: 'Tabs with breadcrumbs',
    description: 'The tab strip, with a sub-view shown as a breadcrumb trail.',
    load: () => import('./examples/tabs/tabs-breadcrumbs.example').then((m) => m.TabsBreadcrumbsExample),
    files: [file('tabs/tabs-breadcrumbs.example.ts')],
  },

  // Theme switch
  {
    id: 'theme-switch-basic',
    title: 'Theme switch',
    description: 'One button that steps through light, dark and system.',
    load: () => import('./examples/theme-switch/theme-switch-basic.example').then((m) => m.ThemeSwitchBasicExample),
    files: [file('theme-switch/theme-switch-basic.example.ts')],
  },
  // Login
  {
    id: 'login-card',
    title: 'Sign-in screen',
    description: 'The sign-in card on its layout, as SharedAuthModule shows it at /login.',
    load: () => import('./examples/login/login-card.example').then((m) => m.LoginCardExample),
    files: [file('login/login-card.example.ts')],
  },
];
