# Style snapshot

No unit test asserts on computed styles, so a change that breaks how things look still passes CI.
This tool is that assertion.

CI runs it on every PR, in the "Visual regression" job of PR validation. You can also run it by
hand, which is quicker while you work on a stylesheet change or an upgrade of Tailwind, Angular or
Font Awesome.

It loads every story in a built Storybook, walks the rendered DOM, and writes the computed value of
around fifty visually meaningful properties for each element to a JSON file. Two snapshots — one
before a change, one after — diff into a list of exactly what moved.

## Running it

The tool drives Chromium through Playwright. Playwright is not a direct dependency of the
workspace; it arrives with `@storybook/test-runner`. Download its browser once:

```bash
npx playwright install chromium
```

Or set `STYLE_SNAPSHOT_CHANNEL=msedge` (or `chrome`) to use an installed browser instead, for a
machine that cannot reach Playwright's CDN. Either is fine: a snapshot is only ever compared with
another taken the same way.

Then build Storybook, capture, make the change, rebuild and capture again:

```bash
npm run build-storybook -- --skip-nx-cache
node tools/style-snapshot/capture.mjs dist/storybook/ui-examples before.json
# ...make the change...
npm run build-storybook -- --skip-nx-cache
node tools/style-snapshot/capture.mjs dist/storybook/ui-examples after.json
node tools/style-snapshot/diff.mjs before.json after.json
```

`--skip-nx-cache` makes sure each build contains the current source, not a cached result.

`diff.mjs` groups the changes by property and caps each list. Add `--full` to list every changed
element. It exits 1 when any element changed, and 0 when none did.

## In CI

The job builds Storybook twice: once for the PR as it would merge, once for the commit it merges
into. It captures both in the light and the dark theme and diffs each pair. Both captures use the
PR's copy of this tool and the same Chromium.

There are no committed baselines. The baseline is the base branch, rebuilt in the same run. A
committed baseline would go stale with every merged style change, and it would only compare
cleanly on the exact browser build that produced it. Rebuilding the base costs a second Storybook
build. In return the diff only ever shows what the PR changes, and there is nothing to update when
you change a style on purpose: once the PR merges, main is the new baseline.

The job writes the capped diff for each theme to its summary. The `visual-regression` artifact
holds the full diffs (`--full`) and all four snapshots, so you can rerun `diff.mjs` on them
locally.

For now the job only reports. A difference adds a warning and the job stays green. To make the diff
fail the job, set `STYLE_DIFF_BLOCKING` to `'true'` in the workflow and make the job a required
check on main. Do that only together with a way to accept an intended change, such as a PR label
the gate step checks. Otherwise every restyle would fail its own PR.

## What it is careful about

**Elements are addressed by position, not by class.** The key for an element is its index path from
the story root plus its tag name. Keying on class names would mean a utility rename changed the key
and the diff showed a removal and an addition rather than the change itself — hiding the one thing
this exists to catch.

**An example host is transparent.** Most stories render an `<example-*>` component from
`libs/ui-examples`, the same one the docs site shows. Its children are keyed as children of its
parent and the host is not recorded, so wrapping a story's markup in an example does not shift
every path below it. Only the outermost `example-*` element is skipped. One nested inside an
example, such as a helper component, is recorded like any other element.

**Animations are held still.** A spinner caught mid-rotation, or the skeleton's pulse caught
mid-fade, differs between two runs of the same build. So before the page settles, and again right
before the capture, infinite animations are paused at their first frame, and finite animations and
transitions jump to their end: the sidebar is captured at its expanded width, as the user sees it
at rest. Each run reads the same values, and none is hidden: a ribbon button's spinner keeps the
opacity that shows whether it is loading. The computed animation and transition properties stay as
they are, so the motion columns still show a change to them. A rotation matrix on an animated
element is still recorded as `<animated>`.

**It waits for the page to stop moving.** Animations are held, but a story keeps working after the
network goes quiet: the data grid debounces a ResizeObserver
for 150ms and then recalculates its viewport, a ribbon button's access check resolves and drops it
to 60% opacity, a web font arrives and reflows everything by a fraction of a pixel. This used to
wait a flat 350ms, which landed in the middle of that -- two runs against one Storybook build
disagreed on 122 of 1331 elements, enough noise to bury a real change. It now polls
box sizes and opacity until they hold still for three rounds. The floor that measured 122 is now 0.

With that, two runs against one build are byte-identical. A story that never settles is captured
anyway after eight seconds, and the diff is where that shows up.

## What it does not do

It compares computed styles, not pixels. A change that produces identical computed values on every
element but a different rendering — a font that fails to load, a background image that 404s, an
`::before` whose content changes — will not show up here. It narrows what a human has to look at;
it does not replace looking.

It also only covers what the stories render. A component state no story reaches is not in the
snapshot.
