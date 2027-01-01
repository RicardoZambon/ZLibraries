---
name: zambon-ui-review
description: Reviews or migrates an Angular application's frontend so that it uses @zambon-dev/ui the way the library intends - tabbed ListView and DetailsView pages, ribbon buttons, ribbon filters, catalog selects, the audit history view, and library components in place of custom ones. Use this skill whenever someone asks to review, audit, check, fix, standardize, modernize or migrate the UI of an application that has @zambon-dev/ui (or the older @zambon-dev/library, framework or shared packages), asks whether a screen follows the library or the pattern, or wants to move custom, Material, PrimeNG or Bootstrap screens to the Zambon library. Also use it when adding a new page to such an application.
---

# Zambon UI review

This skill checks that an application uses `@zambon-dev/ui` as intended, and fixes it where it does
not. Users of these applications move between many of them, so every list, record and filter has to
work the same way. A screen that looks fine but opens outside a tab, or filters from its own search
box, is still a defect.

## Two modes

- **Review**: report only. The report is the one file you may add. The mode for "review", "check",
  "audit".
- **Migrate**: review, then fix. The mode for "migrate", "fix", "make it follow the library".

When the request fits both, do the review and offer the migration at the end. A migration can touch
every screen, so the user should see the findings before it starts.

When the user names only some screens, work on those, plus the setup they depend on. Mention what you
happen to see elsewhere in one line each, and do not change it.

## The rules

| Rule   | The application must                                                                                                           |
| ------ | ------------------------------------------------------------------------------------------------------------------------------ |
| SETUP  | Use `@zambon-dev/ui`, with the shell, reuse strategy, styles and translations wired up.                                        |
| NAV    | Open every page in a tab, from the sidebar or `TabService`. No `Router.navigate`, `routerLink` or own menus.                   |
| VIEW   | Make every page a list view or a details view, on the framework's shells and base classes.                                     |
| LAYOUT | Build lists and records like the App Showcase: the same buttons in the same order, breadcrumbs, read-only records, scroll spy. |
| AUDIT  | Give every details view of an auditable entity the audit history as a child view.                                              |
| BUTTON | Put every page action in the ribbon, as a framework button. No loose buttons in a view.                                        |
| FILTER | Filter grids only through the Filters button in the ribbon. No filter fields or filter buttons around the grid.                |
| SELECT | Use `lib-catalog-select` for every dropdown. Entries come from an endpoint, or from the frontend for a fixed set.              |
| CMP    | Use the library's component wherever one exists. Custom UI only where the library has nothing similar.                         |
| CODE   | Follow the library's conventions for translations, signals and theme tokens.                                                   |

[references/rules.md](references/rules.md) defines each rule: what breaks it, the exceptions, the
fix. Read it before you judge anything. [references/showcase.md](references/showcase.md) lists every
detail of the two views, for the LAYOUT rule. [references/patterns.md](references/patterns.md) has the
code to copy. [references/components.md](references/components.md) maps a need to a component.

**These rules win over the examples in the library's documentation.** The docs also show each
component alone, with plain buttons or fields around it. Those show what the component can do, not
how an application page is built. The library's App Showcase story is the example of a whole application, and it follows these
rules.

## Workflow

### 1. Learn the application

1. Read its `CLAUDE.md`, `package.json` and app config. Note the installed `@zambon-dev/ui` version
   and look up the classes and inputs you name in its types, `node_modules/@zambon-dev/ui/types`. The
   installed types decide what exists: do not use an input or component that the version lacks. If
   a fix needs a newer version, say so in the report rather than upgrading on your own.
2. Look for the backend: a sibling folder, a solution in the same repository, or an OpenAPI file.
   The AUDIT rule and the catalog endpoints depend on it.
3. In migrate mode, check that the work tree is clean and that the application builds **before** you
   change anything. Otherwise you cannot tell your errors from the ones that were there. If the
   production build already fails, for example on a bundle budget, note it, report it, and continue
   with the development configuration.

If the application does not use the package yet, start with the Setup section of `patterns.md`.

### 2. Scan

```bash
node <skill folder>/scripts/scan.mjs <app root>
```

The output lists every page with its tab type and base class, every component, and candidates with
file and line. Use `--src apps/<name>` in a monorepo.

The scanner is a starting point in both directions. A candidate can be a legitimate exception, so
open the file. It also cannot see everything: whether an entity is auditable, whether a custom
component copies a library one, whether a text is translated, whether a list asks for only the first
rows.

### 3. Review every page

Work from the page list, not from the candidates. Open each page's class, template, dataset, data
provider and the components it uses, and judge it against every rule. For LAYOUT, go through
`showcase.md` line by line, with the list view for a list and the details view for a record. A page
whose parts come from a shared base or ribbon component still needs the check: look at what ends up
on the screen. Also check for routes the
scanner could not follow: compare its page list with the route files and the sidebar menu.

Then review the components no page uses directly: modals, shared folders, the layout.

For each finding, record the rule, the file and line, what is wrong and the concrete fix. Name the
library component or class in the fix. Do not report style preferences.

Count one finding per rule and cause on a page: three loose buttons on a page are one BUTTON finding
with three lines. When two rules fit the same line, report the one whose fix solves it: a status
`<select>` above a grid is FILTER, a clickable row that opens a record is NAV, a home-made status
pill is CMP. This keeps the totals comparable between reviews.

You will also meet defects that no rule covers, such as a permission checked on the list but not on
the form, or a list that stops at 100 rows. Report those under "Other defects", because the migration
is the moment to fix them, but do not count them against compliance.

### 4. Run it

Several of the worst defects do not show in the code: a session that cannot renew itself, a reload
that lands on another page, a tab whose title never loads. When the application can start, run it even
in review mode, with a fake API if the real one is out of reach. At least: open each list from the
menu, reload the page on a list and on a record, and look at the console. Take a screenshot of each
list and record and hold it against `showcase.md`, and against the App Showcase when you can open it.
Hidden breadcrumbs or a record that opens ready to edit are seen at once there, and are easy to miss
in the code.

Without a backend, sign in by putting an unexpired JWT in `token` and any name in `username` in
`localStorage`, and answer `POST <BASE_URL>/Authentication/GetActions` with an array of action names.
Ribbon buttons render as `<a role="button">`, not as `<button>`.

If you cannot run it, type-check it with `npx ngc -p tsconfig.app.json --noEmit` and say in the report
that it was not run.

### 5. Report

Use this structure. Chat is fine for a small application; write `zambon-ui-review.md` in the
application's root when there are more findings than fit comfortably in one message.

```markdown
# UI review: <application>

Library: @zambon-dev/ui <version>. Pages reviewed: <n> of <n>.

## Result

<Compliant, or how many findings, on how many pages, and the most important ones.>

## Pages

| Page | Type | NAV | VIEW | LAYOUT | AUDIT | BUTTON | FILTER | SELECT | CMP | CODE |

<One row per page of the application, without the library's own views such as the audit history. In a
cell: ok, the number of findings, "n/a", or "?" when it could not be decided.>

## Findings

### Application-wide

<SETUP findings, and the sidebar menu.>

### <Page or component>

- **BUTTON** `path/file.html:12`: <what is wrong>. Fix: <what to do>.

## Other defects

<Problems outside the rules.>

## Kept as custom

<Custom UI with no library equivalent, and why nothing in the library fits.>

## Open questions

<What only the team can answer. Mark the ones that block a verdict, such as whether an entity is
auditable.>

## Checked

<What you ran, and what you did not.>
```

After a migration, use the same structure for what is **left**, and add two sections before it:
**Changed**, per page, and **What users will notice**.

Say that an application is compliant only when every page has been reviewed against every rule and
there are no findings or blocking questions left. If you skipped something, say what.

### 6. Migrate

Go in this order, because each step stands on the one before:

1. **Setup**: packages, styles, providers, layout.
2. **Routes**: one segment per route, tab shells, details route with its views, sidebar menu.
3. **Lists**: `TabViewList`, dataset, ribbon, then filters.
4. **Records**: data provider, `FormView`, ribbon, the audit view, child lists.
5. **Fields**: catalog selects, then the remaining inputs.
6. **Leftovers**: dialogs, toasts, tooltips, translations, colours, code that is now unused.

Finish one feature, build, then start the next. A broken build across ten features is hard to
untangle.

Keep what the screens do today. The migration changes the UI, not the behaviour, so carry over:

- **Permissions.** A button behind `@if (canEdit)` or a role check becomes `allowedActions`. Three
  traps: the list is "any of", not "all of", so an old check that needs two rights cannot simply
  become a list of two; New is on the list **and** on the form; and Save has a "Save & New" option that
  creates records too. See [Permissions](references/patterns.md#permissions).
- **Validation** rules and messages, default values, field order and conditional fields.
- **Payloads.** The form sends every control, so the display controls of catalog selects are new fields
  in the request. Remove them in `saveModel`.
- **Endpoints.** Do not change the backend without being asked. When it does not match the
  library's contract, such as a missing `/Audit` endpoint or a list that ignores `filters`, adapt in
  the frontend service if that is honest, or report it as a backend gap. Never point a screen at an
  endpoint you made up.

When a screen does something no rule covers, keep it working and list it under open questions.

Some changes come with the library. Tell the user about them, and do not work around them:

- Save stays on the record. "Save & Close" returns to the list.
- The list stays alive behind the record, so it shows the old values after a save until Refresh.
- A record opens read-only, and Edit unlocks it. An application that opened records ready to edit
  changes here, even when that was on purpose.
- Deleting moves from the record to the list.

### 7. Verify

1. Build the application, and run its lint and tests. Compare with the state from step 1.
2. Run the scanner again. Explain every candidate that is left, with the exception it falls under.
3. Run the application, as in step 4. A build does not catch these: open the list from the
   menu, open a record, switch to the audit view and back, press New, Edit and Save, apply and clear
   a filter, delete a row, export the list, open two tabs and switch between them. Look for errors in the console,
   `NullInjectorError` above all.
4. Report again with the same structure. Say what you ran and what you could not run.

## When the library has a gap

Sometimes nothing in the library fits, such as a chart, a map or a kanban board. Then a custom
component is right. Check `components.md` and the installed types first, build it from library parts
and theme tokens, keep the page itself inside the tab shell and the ribbon, and list it under "Kept
as custom". That list tells the library's maintainers what to build next.

## More documentation

The full guides are at https://ricardozambon.github.io/ZLibraries/. As raw Markdown, for example:
`https://raw.githubusercontent.com/RicardoZambon/ZLibraries/main/docs/guides/building-views.md`.
Other guides: `getting-started`, `tabbed-navigation`, `details-views`, `backend-contract`,
`internationalization`, `design-tokens`, `reactivity`, `migrating-to-ui`. Components are under
`docs/components/<name>.md`. They describe the latest release, which may be newer than the installed
one.
