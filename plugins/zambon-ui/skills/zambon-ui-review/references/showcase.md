# The two views, detail by detail

Every list and every record looks and works like the library's App Showcase. This page lists each
detail, so that a review can go through them one by one. Each line that an application does not
follow is a LAYOUT finding, unless another rule already covers it.

In the library's Storybook these are the stories **Shared/App Showcase**, `List View` and
`Details View`. When you have no Storybook address, read the source:
[app-showcase.stories.ts](https://github.com/RicardoZambon/ZLibraries/blob/main/libs/ui-examples/src/shared/showcase/app-showcase.stories.ts).

Contents: [Both views](#both-views) · [List view](#list-view) · [Details view](#details-view) ·
[Small screens](#small-screens)

## Both views

From top to bottom: the tab strip, the breadcrumbs, the ribbon, the content.

| Part        | What to check                                                                                                                                                                                                  |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tab         | A list shows its menu's name. A record shows its own name, or "New customer" while it is new. No spinner stays there.                                                                                          |
| Breadcrumbs | **Always visible**, on the first page of a tab too, where they show one entry. They grow as the user goes on: list, record, view. Each entry goes back. Never hidden with CSS, and no Back button beside them. |
| Ribbon      | One bar, with named groups. It is always there, also when a page has no button of its own. A button that cannot be used now is disabled, and stays in its place.                                               |
| Content     | Fills the rest of the tab and scrolls inside it. The tab strip, breadcrumbs and ribbon never scroll away.                                                                                                      |
| Heading     | The page draws none. No title, description or count above the content: the tab, the breadcrumbs and the record's title bar say where the user is.                                                              |

The standard buttons keep the library's label, icon and order. An application's own actions go in a
named group of their own, after the standard ones.

## List view

### Ribbon

| Group (key)                     | Buttons, in this order              |
| ------------------------------- | ----------------------------------- |
| Entity (`RibbonGroup-Entity`)   | **New**, **Open**, **Delete**       |
| General (`RibbonGroup-General`) | **Filter**, **Refresh**, **Export** |

- **New** is always enabled. It opens `/new` in the same tab.
- **Open** is enabled while exactly one row is selected.
- **Delete** is enabled while a row is selected: `[disabled]="!hasRowsSelected"`. It asks in the
  button's own dialog, and then the grid reloads. Deleting belongs here, **not** on the record.
- **Filter** comes before Refresh. Its icon turns amber while a filter is on, and a Clear button appears.
- **Export** has a menu of formats. It sends the filters that are on, and exports every row they
  match, not only the loaded ones. The dataset overrides `export()`. Offer only formats the
  backend writes: set `[options]`, and point `[defaultOption]` at the usual one.
- A list whose rows have no page of their own, such as a small lookup, has only the General group.

A missing button is a finding when the application can do the action somewhere else, such as a
Delete on the record. When the application cannot do it at all, put it under open questions.

### Grid

- `lib-data-grid` is the only thing below the ribbon. It fills the height, and only its rows scroll.
- A cell is plain text. The name is not a link or a button: a click selects the row, and a double
  click or Open opens it.
- One value per column. No second line in a cell, and no icon or hint mixed into the name.
- Free text columns share the width. Short values have a fixed `size`, such as `7rem` for a status.
- A status is a `badge` column with an intent per value. A yes or no is a `boolean` column. Numbers,
  money and dates use their column types, so they align and follow the language.
- Row height, stripes, header and the empty and loading messages are the library's.
- A sum or a note about the rows goes in the grid's `footer`, never above the grid.

### Filter dialog

`modalSize="xl"`, a title of its own such as "Filter customers", and the fields in one
`lib-form-group`. The dialog brings its own Cancel and Confirm buttons. The fields are the ones users
search by, usually the grid's columns.

## Details view

### Ribbon

| Group                         | Buttons, in this order      | Comes from |
| ----------------------------- | --------------------------- | ---------- |
| Entity (`RibbonGroup-Entity`) | **New**, **Edit**, **Save** | The view   |
| Page, at the far right        | **Views**                   | The shell  |

- **No Delete.** It is on the list.
- **No Undo, Discard, Back or Close button.** Edit turns into a red **Cancel** while the form is being
  edited, and Cancel puts the old values back. The breadcrumbs go back.
- **Save** is disabled until the user edits. Its menu has Save, Save & Close and Save & New. After
  Save, the record is read-only again. There is no second Save at the foot of the form.

### States

| State        | Form                  | Ribbon                                             |
| ------------ | --------------------- | -------------------------------------------------- |
| Record opens | **Read-only**         | New, Edit; Save disabled; Views                    |
| After Edit   | Fields                | New, Cancel, Save; Views                           |
| New record   | Fields                | Only Save. New and Edit are hidden, Views disabled |
| After Save   | Read-only             | As when it opens                                   |
| After Cancel | Read-only, old values | As when it opens                                   |

- Read-only means **text**, not disabled boxes. The library's fields do this by themselves, and a
  custom field has to do it too, by reading `FormService.isEditMode`.
- `FormView` gives all of this. A page that calls `beginEdit()` for a saved record, or enables the
  form itself, breaks it. The Edit button does not know about it and still says Edit.
- A record the user may not change has no Edit and no Save. Hide them with `allowedActions`, or with
  `@if` when it depends on the record.

### Body

```text
title bar with the record's name     (from the shell)
lib-group-scroll-spy                 links on the right, one per section
└ form
  ├ lib-group-accordion "Details"    folds; 1, 2 or 3 columns by its own width
  │ ├ lib-form-group "Customer"      heading with a line, label left of each field
  │ ├ lib-form-group "Commercial"
  │ └ lib-form-group "Additional information"
  ├ lib-group-accordion "Addresses"  only for a saved record
  │ └ child list
  └ lib-group-accordion "Units"
    └ child list
```

- **The scroll spy is on every record**, also when there is one section. It is what makes the
  record scroll inside its frame.
- The accordions are the sections. Their labels are short and different from each other, and need the
  `translate` pipe.
- The fields are in `lib-form-group`s with a heading, by subject. Put the groups directly in the
  accordion, which places them side by side. No own columns, cards, padding or maximum width.
- The first group holds the name and what identifies the record. Long text and files come last.
- A field that must have a value uses `validations` with a text, and its catalog select has
  `[clearable]="false"`.
- Money uses `lib-number-input` with `currency`, in the `template` of `lib-form-input-group`. A file uses
  `framework-file-upload`.
- Calculated values of the record, such as a balance, are read-only fields in a group. They are not a
  banner above the form.

### Child lists in the form

- Each one has its own accordion after the fields, inside `@if (hasEntityID)`, and its host takes the
  whole row: `:host { grid-column: 1 / -1; }`.
- The grid's own toolbar has **Edit**, **Refresh** and **Export**, with `iconSize="small"`. Edit opens
  a dialog and works also while the record is read-only.
- Rows that belong to the record: `lib-multi-editor`, with the grid on the left and the fields of the
  chosen row on the right. Links to other records: `lib-multi-select`, with every record on the left
  and the chosen ones on the right. Both `size="5xl"`, and nothing is saved until Confirm changes.

### Views

The menu lists **Details** first and **History** last, with any other list of the record between them.
The labels are `Button-Views-Details` and `Button-Views-History`. Each view has its own ribbon, and
the title bar stays. History shows the services on the left and the changes of the chosen one on the
right, with Refresh and Filter in the ribbon.

## Small screens

The library does all of this. An application adds no phone version of a page.

- The ribbon keeps the icons and drops the labels.
- Labels go above the fields, the groups become one column, and the scroll spy's links disappear.
- The tab strip and the breadcrumbs stay.
- Fixed column sizes take the width first. Check that the name is still readable at 375px: give it
  a minimum, such as `minmax(8rem, 1fr)`, and the grid scrolls sideways.
