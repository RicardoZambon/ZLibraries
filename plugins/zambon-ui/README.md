# zambon-ui

A Claude Code plugin for applications that use `@zambon-dev/ui`. Its one skill, `zambon-ui-review`,
checks that the frontend follows the library: pages in tabs, buttons and filters in the ribbon,
catalog selects, the audit history view, and library components in place of custom ones.

## Install

In a Claude Code session:

```text
/plugin marketplace add RicardoZambon/ZLibraries
/plugin install zambon-ui@zambon-dev
```

The first command clones this repository. To fetch only the plugin, run this in a shell instead:

```bash
claude plugin marketplace add RicardoZambon/ZLibraries --sparse .claude-plugin plugins
```

## Use

Open the application in Claude Code and ask for it in your own words, or run the skill:

```text
/zambon-ui:zambon-ui-review review this application
/zambon-ui:zambon-ui-review migrate the customers feature
```

A review only reports. A migration reviews first, then changes the code.

## Update

Updates are off by default. Turn on auto-update for `zambon-dev` under **Marketplaces** in `/plugin`,
or update by hand:

```bash
claude plugin update zambon-ui@zambon-dev
```

## Share it with a team

Run these in the application's repository and commit the `.claude/settings.json` they write:

```bash
claude plugin marketplace add RicardoZambon/ZLibraries --scope project
claude plugin install zambon-ui@zambon-dev --scope project
```

Each person who trusts the folder gets the marketplace, and runs the second command once.

## Change it

A change to `libs/ui` that affects how applications should be written also changes the skill, in the
same pull request. Leave `version` out of `plugin.json` and `marketplace.json`: without it, every
commit to `main` that changes the plugin is an update. The validator warns about the missing version; that is
expected. Check your change before you push:

```bash
claude plugin validate .
claude plugin validate plugins/zambon-ui
```
