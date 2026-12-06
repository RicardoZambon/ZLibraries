// Captures a deterministic snapshot of the computed styles every story renders.
//
// The Tailwind 4 migration changes CSS and nothing else; the repository's own guide says the
// result is visual and that no test asserts on computed styles, so a broken upgrade passes CI.
// This is that assertion: run it against the built Storybooks before the migration and after, and
// diff the two JSON files.
//
//   node tools/style-snapshot/capture.mjs <storybook-dist-dir> <out.json> [port]
//
// STYLE_SNAPSHOT_CHANNEL picks an installed browser (`msedge`, `chrome`) over the one Playwright
// downloads, for a machine that cannot reach its CDN. Either is fine: a snapshot is only ever
// compared with another taken the same way, so what matters is that both runs use one engine.

import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { writeFileSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';

const [, , distDir, outFile, portArg] = process.argv;
const port = Number(portArg ?? 6199);

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json',
};

const server = createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  let filePath = resolve(join(distDir, urlPath));
  if (!filePath.startsWith(resolve(distDir))) {
    res.writeHead(403).end();
    return;
  }
  if (existsSync(filePath) && statSync(filePath).isDirectory()) filePath = join(filePath, 'index.html');
  if (!existsSync(filePath)) {
    res.writeHead(404).end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': MIME[extname(filePath)] ?? 'application/octet-stream' });
  res.end(readFileSync(filePath));
});

// The properties a restyle actually moves. Layout and box metrics catch a renamed spacing or
// radius utility; colour and shadow catch a changed palette or default; filter catches `blur`.
const PROPS = [
  'display',
  'position',
  'visibility',
  'opacity',
  'z-index',
  'color',
  'background-color',
  'background-image',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'border-top-style',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-left-radius',
  'border-bottom-right-radius',
  'box-shadow',
  'outline-width',
  'outline-style',
  'outline-color',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'width',
  'height',
  'min-width',
  'min-height',
  'max-width',
  'font-size',
  'font-weight',
  'line-height',
  'letter-spacing',
  'text-align',
  'text-transform',
  'flex-direction',
  'justify-content',
  'align-items',
  'gap',
  'flex-grow',
  'flex-shrink',
  'flex-basis',
  'grid-template-columns',
  'overflow-x',
  'overflow-y',
  'filter',
  'backdrop-filter',
  'transform',
  'cursor',
  'pointer-events',
  'animation-name',
  'animation-iteration-count',
  /* Motion is a token family of its own, and these three are how it is observed. Without them a
     mistyped duration reads as a clean diff: the element still animates, just instantly. Adding
     them invalidates earlier snapshots, so it has to happen before a baseline, never after. */
  'transition-property',
  'transition-duration',
  'transition-timing-function',
];

/*
 * Brings every animation to a state that does not depend on when the capture runs. An infinite
 * one, such as a spinner or the skeleton's pulse, has no end, so it is paused at its first frame.
 * Anything else, a finite animation or a CSS transition, jumps to its end: that is the state the
 * user sees at rest, such as the sidebar at its expanded width. Rewinding a transition instead would
 * record the state from before the change. An animation that already finished is left as it is.
 *
 * Installed on the page once and called from both the settle check and the capture, so the two
 * cannot drift apart.
 */
const holdAnimations = () => {
  window.__styleSnapshotHoldAnimations = () =>
    document.getAnimations().forEach((animation) => {
      if (animation.playState === 'finished') return;
      if (animation.effect?.getComputedTiming().endTime === Infinity) {
        animation.pause();
        animation.currentTime = 0;
      } else {
        animation.finish();
      }
    });
};

const pauseAnimations = (page) => page.evaluate(() => window.__styleSnapshotHoldAnimations());

/*
 * Wait until the page stops moving, rather than for a fixed time.
 *
 * Holding animations is not enough. A story keeps doing asynchronous work after the network
 * goes quiet -- the data grid debounces a ResizeObserver for 150ms and then recalculates its
 * viewport, a ribbon button's access check resolves and drops it to 60% opacity, a web font
 * arrives and reflows everything by a fraction of a pixel. A fixed 350ms landed in the middle of
 * that: two runs against one build of the shared Storybook disagreed on 122 of 1331 elements,
 * which is more than enough noise to bury the change you are looking for.
 *
 * The fingerprint is deliberately cheap, and different from what gets captured: box size and
 * opacity are what the late work moves, and reading them is one pass over the tree.
 */
const settle = async (page, { interval = 120, stableRounds = 3, timeout = 8000 } = {}) => {
  const fingerprint = () =>
    page.evaluate(() => {
      // Late work, such as the access check, often changes a value through a transition. Held
      // here, the transition jumps to its end, so the check sees the new value and waits for it.
      window.__styleSnapshotHoldAnimations();
      const root = document.querySelector('#storybook-root') ?? document.body;
      const parts = [];
      const walk = (el) => {
        const box = el.getBoundingClientRect();
        parts.push(`${box.width}:${box.height}:${getComputedStyle(el).opacity}`);
        [...el.children].forEach(walk);
      };
      [...root.children].forEach(walk);
      return parts.join('|');
    });

  let previous = await fingerprint();
  let stable = 0;
  const deadline = Date.now() + timeout;

  while (Date.now() < deadline) {
    await page.waitForTimeout(interval);
    const current = await fingerprint();
    if (current === previous) {
      if (++stable >= stableRounds) return;
    } else {
      stable = 0;
      previous = current;
    }
  }
  // Falling out of the loop is not fatal: a story that never settles is still captured, and the
  // diff is where that shows up.
};

const run = async () => {
  await new Promise((r) => server.listen(port, r));
  const index = JSON.parse(readFileSync(join(distDir, 'index.json'), 'utf8'));
  const ids = Object.keys(index.entries).sort();

  // Light unless asked otherwise. The two themes are separate baselines and are never diffed
  // against each other: flipping `color-scheme` changes how the browser paints native controls
  // and scrollbars, so every form element in the run would light up.
  const theme = process.env.STYLE_SNAPSHOT_THEME === 'dark' ? 'dark' : 'light';
  const themeParam = `&globals=theme:${theme}`;

  const channel = process.env.STYLE_SNAPSHOT_CHANNEL;
  const browser = await chromium.launch(channel ? { channel } : {});
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

  // Set before any bundle runs, so the theme decorator sees it on the very first render.
  await page.addInitScript((value) => {
    window.__FORCED_THEME__ = value;
  }, theme);
  await page.addInitScript(holdAnimations);

  const snapshot = {};
  for (const id of ids) {
    await page.goto(`http://localhost:${port}/iframe.html?id=${encodeURIComponent(id)}&viewMode=story${themeParam}`, {
      waitUntil: 'networkidle',
    });
    await page.evaluate(() => document.fonts?.ready);
    // Animations make a snapshot non-deterministic: a spinner mid-rotation or a pulse mid-fade is
    // not a regression. They are held, see holdAnimations, so every run reads the same values,
    // while the computed animation and transition properties stay as they are, for the motion
    // columns. Held before settling, so a pulse does not keep the page from holding still, and
    // again right before the capture, for anything that started since.
    await pauseAnimations(page);
    await settle(page);
    await pauseAnimations(page);

    snapshot[id] = await page.evaluate((props) => {
      const root = document.querySelector('#storybook-root') ?? document.body;
      const out = [];
      // A stable address for each element: its index path from the story root, plus its tag. Class
      // names are deliberately not part of the key -- a utility rename would change the key and
      // hide the very difference this is looking for.
      //
      // An example host is transparent. A story renders `<example-*>`, the component the docs site
      // also shows, around markup that used to sit directly in the story. Keying through that host
      // would shift every path below it, so its children are keyed as children of its parent and
      // the host itself is not recorded. Only the outermost one: an `example-*` element inside an
      // example is the example's own markup, such as a helper component, and is recorded as usual.
      const isExampleHost = (el, insideExample) => !insideExample && el.tagName.toLowerCase().startsWith('example-');
      const keyedChildren = (el, insideExample) =>
        [...el.children].flatMap((child) =>
          isExampleHost(child, insideExample) ? keyedChildren(child, true) : [[child, insideExample]],
        );
      const walk = (el, path, insideExample) => {
        const cs = getComputedStyle(el);
        const styles = {};
        for (const p of props) styles[p] = cs.getPropertyValue(p);
        // A spinner is mid-rotation at an arbitrary angle, so its matrix differs between two runs
        // of the same build. Whether it animates is the signal; the angle is noise.
        if (styles['animation-name'] !== 'none' && styles.transform.startsWith('matrix')) {
          styles.transform = '<animated>';
        }
        out.push({ path, tag: el.tagName.toLowerCase(), styles });
        keyedChildren(el, insideExample).forEach(([child, inside], i) => walk(child, `${path}/${i}`, inside));
      };
      keyedChildren(root, false).forEach(([child, inside], i) => walk(child, String(i), inside));
      return out;
    }, PROPS);
  }

  await browser.close();
  server.close();
  writeFileSync(outFile, JSON.stringify(snapshot, null, 1));
  const elements = Object.values(snapshot).reduce((n, s) => n + s.length, 0);
  console.log(`captured ${ids.length} stories, ${elements} elements -> ${outFile}`);
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
