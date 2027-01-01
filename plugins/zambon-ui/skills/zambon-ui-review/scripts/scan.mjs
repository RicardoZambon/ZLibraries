#!/usr/bin/env node
/**
 * Lists the pages of an Angular application and the places that may break the @zambon-dev/ui
 * patterns. It reads files and changes nothing.
 *
 *   node scan.mjs <app root> [--src <folder>] [--json]
 *
 * It needs the TypeScript compiler, which it takes from the application's node_modules.
 * A result is a candidate, not a verdict: open the file before you report it.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';

const argv = process.argv.slice(2);
const srcAt = argv.indexOf('--src');
const srcArgument = srcAt >= 0 ? argv[srcAt + 1] : undefined;
const root = resolve(argv.find((arg, i) => !arg.startsWith('--') && (srcAt < 0 || i !== srcAt + 1)) ?? '.');
const source = srcArgument ? resolve(root, srcArgument) : root;

function fail(message) {
  console.error(message);
  process.exit(2);
}

if (!existsSync(source)) fail(`Folder not found: ${source}`);

let ts;
try {
  ts = createRequire(join(root, 'package.json'))('typescript');
} catch {
  fail(`TypeScript not found from ${root}. Install the application's dependencies first, then run this again.`);
}

// ---------------------------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------------------------

const SKIPPED_FOLDERS = new Set(['node_modules', 'dist', 'coverage', 'tmp', 'bin', 'obj', 'e2e']);

function* walk(folder, kind) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIPPED_FOLDERS.has(entry.name) && !entry.name.startsWith('.')) yield* walk(join(folder, entry.name), kind);
    } else if (kind.test(entry.name) && !/\.(spec|test|stories|d)\.ts$/.test(entry.name)) {
      yield join(folder, entry.name);
    }
  }
}

const findings = [];
const classes = new Map(); // name -> { name, base, file, line, template, templateFile, templateLine, editStarts }
const routeArrays = new Map(); // exported name, or file for a default export -> AST array
const routeRoots = []; // { file, sourceFile, node, name }

const short = (file) => relative(root, file).split('\\').join('/');
const lineOf = (sourceFile, node) => sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;

function report(rule, file, line, message) {
  findings.push({ rule, file: short(file), line, message });
}

// ---------------------------------------------------------------------------------------------
// TypeScript
// ---------------------------------------------------------------------------------------------

/**
 * Up to 1.22.1, a menu answered at once left a reloaded tab without its title. The release that fixed
 * it also added `newAllowedActions`, so its presence tells the two apart whatever the version is.
 */
const LOSES_SYNC_TITLE = (() => {
  try {
    const types = join(root, 'node_modules/@zambon-dev/ui/types/zambon-dev-ui-framework.d.ts');
    return !readFileSync(types, 'utf8').includes('newAllowedActions');
  } catch {
    return true;
  }
})();

const OLD_PACKAGES = /^@zambon-dev\/(library|framework|shared)(\/|$)/;
const OTHER_UI_LIBRARIES =
  /^(@angular\/material|primeng|ng-zorro-antd|@ng-bootstrap\/|ngx-bootstrap|@ng-select\/|ag-grid|@ag-grid|devextreme|@progress\/kendo|@syncfusion\/|@clr\/|ngx-toastr|sweetalert2|@sweetalert2\/|ngx-datatable|@swimlane\/ngx-datatable|bootstrap(\/|$))/;
const DEPRECATED =
  /^(Button(Edit|New|OpenRecord|Save|Views)LegacyComponent|LegacyTabViewList|LegacyTabViewDetails|LegacySubViewForm|ChildListLegacy|MultiEditorLegacyModal|LibraryModule|Framework(|Components|Buttons|Modals|Views)Module)$/;

function propertyOf(object, name) {
  return object.properties.find(
    (p) =>
      ts.isPropertyAssignment(p) && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) && p.name.text === name,
  )?.initializer;
}

function unwrap(node) {
  while (
    node &&
    (ts.isAsExpression(node) ||
      ts.isTypeAssertionExpression(node) ||
      ts.isParenthesizedExpression(node) ||
      ts.isSatisfiesExpression(node))
  ) {
    node = node.expression;
  }
  return node;
}

const isRoute = (node) =>
  ts.isObjectLiteralExpression(node) &&
  propertyOf(node, 'path') !== undefined &&
  ['component', 'children', 'loadChildren', 'loadComponent', 'redirectTo'].some((key) => propertyOf(node, key));

function readClass(sourceFile, file, node) {
  const name = node.name?.text ?? '(anonymous)';
  const base = node.heritageClauses
    ?.find((clause) => clause.token === ts.SyntaxKind.ExtendsKeyword)
    ?.types[0]?.expression.getText(sourceFile);
  const entry = { name, base, file, line: lineOf(sourceFile, node) };

  const decorator = (ts.getDecorators?.(node) ?? []).find(
    (d) => ts.isCallExpression(d.expression) && d.expression.expression.getText(sourceFile) === 'Component',
  );
  const metadata = decorator?.expression.arguments[0];
  if (metadata && ts.isObjectLiteralExpression(metadata)) {
    entry.isComponent = true;
    entry.selector = propertyOf(metadata, 'selector')?.text;
    const template = propertyOf(metadata, 'template');
    const templateUrl = propertyOf(metadata, 'templateUrl');
    if (template) {
      entry.template = template.getText(sourceFile).slice(1, -1);
      entry.templateFile = file;
      entry.templateLine = lineOf(sourceFile, template);
    } else if (templateUrl?.text) {
      const templateFile = resolve(dirname(file), templateUrl.text);
      if (existsSync(templateFile)) {
        entry.template = readFileSync(templateFile, 'utf8');
        entry.templateFile = templateFile;
        entry.templateLine = 1;
      }
    }
  }
  classes.set(name, entry);
  return entry;
}

function readTypeScript(file) {
  const sourceFile = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);

  const visit = (node, owner) => {
    if (ts.isClassDeclaration(node)) owner = readClass(sourceFile, file, node);

    if (owner && ts.isCallExpression(node) && /(^|\.)beginEdit$/.test(node.expression.getText(sourceFile)))
      (owner.editStarts ??= []).push(lineOf(sourceFile, node));

    // Inline styles of a component.
    if (ts.isPropertyAssignment(node) && node.name.getText(sourceFile) === 'styles')
      readStyles(file, node.initializer.getText(sourceFile), lineOf(sourceFile, node.initializer));

    if (ts.isImportDeclaration(node)) {
      const from = node.moduleSpecifier.text;
      if (OLD_PACKAGES.test(from))
        report('SETUP', file, lineOf(sourceFile, node), `import from the retired package ${from}`);
      if (OTHER_UI_LIBRARIES.test(from))
        report('CMP', file, lineOf(sourceFile, node), `import from another UI library: ${from}`);
      for (const element of node.importClause?.namedBindings?.elements ?? []) {
        const imported = (element.propertyName ?? element.name).text;
        if (DEPRECATED.test(imported)) report('CMP', file, lineOf(sourceFile, element), `deprecated API ${imported}`);
        if (imported === 'ChangeDetectorRef')
          report('CODE', file, lineOf(sourceFile, element), 'ChangeDetectorRef; hold template state in signals');
      }
    }

    if (ts.isCallExpression(node)) {
      const callee = node.expression.getText(sourceFile).replace(/\s+/g, '');
      const line = lineOf(sourceFile, node);
      if (/router\.(navigate|navigateByUrl)$/i.test(callee))
        report('NAV', file, line, `${callee}() bypasses the tabs; use TabService`);
      if (/^(window\.)?(confirm|alert|prompt)$/.test(callee))
        report('CMP', file, line, `native ${callee}(); use the library modals or toasts`);
      if (/^window\.open$/.test(callee))
        report('NAV', file, line, 'window.open(); an application page must open in a tab');
      if (/JwtModule\.forRoot$/.test(callee) && !/disallowedRoutes/.test(node.getText(sourceFile))) {
        report(
          'SETUP',
          file,
          line,
          'JwtModule without disallowedRoutes; an expired session blocks every request, sign-in included',
        );
      }
      if (/\.setFilters$/.test(callee) && owner?.base !== 'FiltersBase') {
        report(
          'FILTER',
          file,
          line,
          `${callee}() outside a FiltersBase component; filter through the ribbon Filters button`,
        );
      }
    }

    if (
      ts.isBinaryExpression(node) &&
      node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
      /(^|\.)location(\.href)?$/.test(node.left.getText(sourceFile))
    ) {
      report('NAV', file, lineOf(sourceFile, node), 'assignment to location; use TabService');
    }

    if (ts.isArrayLiteralExpression(node) && node.elements.some((element) => isRoute(unwrap(element)))) {
      let holder = node.parent;
      while (
        holder &&
        !ts.isVariableDeclaration(holder) &&
        !ts.isExportAssignment(holder) &&
        !isRoute(holder) &&
        !ts.isSourceFile(holder)
      ) {
        holder = holder.parent;
      }
      if (!holder || !isRoute(holder)) {
        const name = holder && ts.isVariableDeclaration(holder) ? holder.name.getText(sourceFile) : undefined;
        const entry = { file, sourceFile, node, name };
        routeRoots.push(entry);
        routeArrays.set(name ?? file, entry);
      }
    }

    if (ts.isStringLiteralLike(node) && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(node.text)) {
      report('CODE', file, lineOf(sourceFile, node), `hex colour ${node.text}; use the theme tokens or a badge intent`);
    }

    if (
      ts.isMethodDeclaration(node) &&
      LOSES_SYNC_TITLE &&
      node.name.getText(sourceFile) === 'getMenuFromUrl' &&
      /[^.\w]of\(/.test(node.body?.getText(sourceFile) ?? '') &&
      !/asyncScheduler|delay\(|timer\(/.test(node.body.getText(sourceFile))
    ) {
      report(
        'SETUP',
        file,
        lineOf(sourceFile, node),
        'getMenuFromUrl answers synchronously; the title of a reloaded tab is lost',
      );
    }

    ts.forEachChild(node, (child) => visit(child, owner));
  };
  visit(sourceFile, undefined);
}

/** CSS that hides the breadcrumbs, or that changes a library component from outside. */
function readStyles(file, css, firstLine) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
  for (const match of text.matchAll(/([^{};]*\b(?:lib|framework|shared)-[a-z][\w-]*[^{};]*)\{([^{}]*)/g)) {
    const [whole, selector, body] = match;
    const start = match.index + whole.search(/\S/);
    const line = firstLine + text.slice(0, start).split('\n').length - 1;
    const name = /\b(?:lib|framework|shared)-[a-z][\w-]*/.exec(selector)[0];
    if (/framework-tab-breadcrumbs/.test(selector) && /display:\s*none/.test(body))
      report('LAYOUT', file, line, 'the breadcrumbs are hidden; they always show');
    else report('CMP', file, line, `CSS on <${name}> from outside; use the theme tokens`);
  }
}

for (const file of walk(source, /\.ts$/)) readTypeScript(file);
for (const file of walk(source, /\.(css|scss)$/)) readStyles(file, readFileSync(file, 'utf8'), 1);

// ---------------------------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------------------------

const pages = [];
const linked = new Set();

/** The route array a `loadChildren` or a spread points at, by its exported name or default export. */
function resolveArray(expression, sourceFile, file) {
  const node = unwrap(expression);
  if (!node) return undefined;
  if (ts.isIdentifier(node)) return routeArrays.get(node.text);
  const text = node.getText(sourceFile);
  const named = /=>\s*\(?\s*\w+\.(\w+)/.exec(text)?.[1];
  if (named && named !== 'default') return routeArrays.get(named);
  const path = /import\(\s*['"]([^'"]+)['"]\s*\)/.exec(text)?.[1];
  return path ? routeArrays.get(resolve(dirname(file), `${path}.ts`)) : undefined;
}

function viewTypeOf(data, sourceFile) {
  const text = data?.getText(sourceFile) ?? '';
  if (!/FRAMEWORK_VIEW_TYPE|frameworkViewType/.test(text)) return undefined;
  return /FrameworkViewType\.Details|['"]details['"]/.test(text) ? 'Details' : 'List';
}

function classNameOf(route, sourceFile) {
  const component = propertyOf(route, 'component');
  if (component) return component.getText(sourceFile);
  const lazy = propertyOf(route, 'loadComponent');
  if (!lazy) return undefined;
  return /=>\s*\(?\s*\w+\.(\w+)/.exec(lazy.getText(sourceFile))?.[1] ?? '(lazy component)';
}

function readRoutes(entry, context) {
  const { sourceFile, file, node } = entry;
  const components = [];
  for (const raw of node.elements) {
    if (ts.isSpreadElement(raw)) {
      const target = resolveArray(raw.expression, sourceFile, file);
      if (target && !context.seen.has(target)) {
        linked.add(target);
        components.push(...readRoutes(target, { ...context, seen: new Set([...context.seen, target]) }));
      }
      continue;
    }
    const route = unwrap(raw);
    if (!isRoute(route)) continue;

    const line = lineOf(sourceFile, route);
    const path = propertyOf(route, 'path')?.text ?? '?';
    const url = `${context.url}/${path}`.replace(/\/+/g, '/');
    const viewType = viewTypeOf(propertyOf(route, 'data'), sourceFile);
    const component = classNameOf(route, sourceFile);
    const inLayout = context.inLayout || component === 'MainLayoutComponent';
    const tab = viewType ? { viewType, url } : context.tab;
    if (component) components.push(component);

    if (path.includes('/') && !propertyOf(route, 'redirectTo')) {
      report('NAV', file, line, `route path '${path}' has several segments; nest one segment per route`);
    }

    const children = unwrap(propertyOf(route, 'children'));
    const lazy = propertyOf(route, 'loadChildren');
    let below = [];
    const childContext = { ...context, inLayout, tab, url };
    if (children && ts.isArrayLiteralExpression(children)) {
      below = readRoutes({ ...entry, node: children }, childContext);
    } else if (children || lazy) {
      const target = resolveArray(children ?? lazy, sourceFile, file);
      if (target && !context.seen.has(target)) {
        linked.add(target);
        below = readRoutes(target, { ...childContext, seen: new Set([...context.seen, target]) });
      }
    }
    components.push(...below);

    if (viewType === 'Details') {
      if (!path.startsWith(':')) report('VIEW', file, line, `Details route '${url}' has no record parameter`);
      else if (path !== ':id') report('VIEW', file, line, `Details route '${url}' must name its parameter 'id'`);
      if (!propertyOf(propertyOf(route, 'data'), 'dataProvider'))
        report('VIEW', file, line, `Details route '${url}' has no dataProvider`);
      if (!below.includes('ServicesHistoryViewComponent')) {
        report(
          'AUDIT',
          file,
          line,
          `Details route '${url}' has no ServicesHistoryViewComponent; check whether the entity is auditable`,
        );
      }
      if (component !== 'DefaultDetailsTabViewComponent')
        report('VIEW', file, line, `Details route '${url}' uses ${component} as its shell`);
    }
    if (viewType === 'List' && component !== 'DefaultTabViewComponent') {
      report('VIEW', file, line, `List route '${url}' uses ${component} as its shell`);
    }

    const isLeaf = component && !viewType && below.length === 0;
    if (isLeaf) {
      const base = classes.get(component)?.base;
      pages.push({ url, component, base, tab: tab?.viewType ?? 'NONE', file: short(file), line });
      const parameter = path.split('/').at(-1);
      if (!tab && context.inLayout && parameter.startsWith(':') && parameter !== ':id')
        report('VIEW', file, line, `the record parameter of '${url}' must be ':id'`);
      if (!tab) report('NAV', file, line, `page '${url}' (${component}) opens outside a tab shell`);
      else if (classes.has(component)) checkPageClass(classes.get(component), tab.viewType);
    }
  }
  return components;
}

const PAGE_BASES = new Set(['TabViewList', 'ListView', 'FormView', 'TabViewBase']);

/** Follows the application's own intermediate base classes up to one from the package. */
function rootBase(entry) {
  const seen = new Set();
  let base = entry.base;
  while (base && !PAGE_BASES.has(base) && classes.has(base) && !seen.has(base)) {
    seen.add(base);
    base = classes.get(base).base;
  }
  return base;
}

function checkPageClass(entry, viewType) {
  const base = rootBase(entry);
  const hasGrid = /<lib-data-grid\b/.test(entry.template ?? '');
  if (!PAGE_BASES.has(base)) {
    report(
      'VIEW',
      entry.file,
      entry.line,
      `${entry.name} is a page but extends ${entry.base ?? 'nothing'}; use a framework view base class`,
    );
  } else if (viewType === 'List' && base === 'ListView') {
    report(
      'VIEW',
      entry.file,
      entry.line,
      `${entry.name} is a top-level list; extend TabViewList (ListView is for lists inside a record)`,
    );
  } else if (viewType === 'Details' && base === 'TabViewList') {
    report(
      'VIEW',
      entry.file,
      entry.line,
      `${entry.name} is a list inside a record; extend ListView, which scopes it to the record`,
    );
  } else if (hasGrid && base === 'TabViewBase') {
    report(
      'VIEW',
      entry.file,
      entry.line,
      `${entry.name} has a grid; extend ${viewType === 'List' ? 'TabViewList' : 'ListView'}`,
    );
  }
}

// Arrays another array points at are read through it, so read those that link others first.
const pointedAt = new Set();
for (const entry of routeRoots) {
  const visit = (node) => {
    if (ts.isSpreadElement(node)) pointedAt.add(resolveArray(node.expression, entry.sourceFile, entry.file));
    if (ts.isPropertyAssignment(node) && ['children', 'loadChildren'].includes(node.name.getText(entry.sourceFile))) {
      if (!ts.isArrayLiteralExpression(unwrap(node.initializer))) {
        pointedAt.add(resolveArray(node.initializer, entry.sourceFile, entry.file));
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(entry.node);
}
const rootContext = (entry) => ({ inLayout: false, seen: new Set([entry]), tab: undefined, url: '' });
for (const entry of routeRoots.filter((e) => !pointedAt.has(e))) readRoutes(entry, rootContext(entry));
// What is left is in a cycle or was not reached; read it on its own rather than skip it silently.
for (const entry of routeRoots.filter((e) => pointedAt.has(e) && !linked.has(e))) readRoutes(entry, rootContext(entry));

// ---------------------------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------------------------

const VOID = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr',
]);
const MODALS = /^(lib-modal|lib-multi-editor|lib-multi-select|framework-confirm-modal|framework-error-modal)$/;
const FILTER_WORDS = /filter|search|filtr|pesquis|busca|limpar/i;
/** Tailwind palette classes and hex colours, which do not follow the theme. */
const RAW_COLOUR =
  /\b(bg|text|border|ring|fill|stroke|from|to|via|divide|outline)-(white|black|(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b|#([0-9a-f]{6}|[0-9a-f]{3})\b(?=["';\s])/i;
const RIBBON_ITEM_BASES = new Set(['FiltersBase', 'BaseButton', 'BaseFormViewButton', 'RibbonGroupChild']);

function readTemplate(entry) {
  const file = entry.templateFile;
  // Comments become blanks, so that the line numbers hold.
  const html = entry.template.replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, ' '));
  const lineAt = (index) => entry.templateLine + html.slice(0, index).split('\n').length - 1;
  const hasGrid = /<(lib-data-grid|table)\b/.test(html);
  const isRibbonItem = RIBBON_ITEM_BASES.has(entry.base);
  const stack = [];
  const tag = /<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;

  for (let match = tag.exec(html); match; match = tag.exec(html)) {
    const [, closing, rawName, attributes] = match;
    const name = rawName.toLowerCase();
    if (closing) {
      const at = stack.findLastIndex((open) => open.name === name);
      if (at >= 0) stack.length = at;
      continue;
    }

    const has = (attribute) => new RegExp(`(^|\\s)[[(]?${attribute}[\\])]?(?=[\\s=/]|$)`).test(attributes);
    const inside = (test) => stack.some(test);
    const inRibbon = isRibbonItem || inside((e) => e.isRibbon);
    const inModal = inside((e) => MODALS.test(e.name));
    const inFilters = inside((e) => e.name === 'framework-button-filters');
    const inGridSlot = inside((e) => e.isGridSlot);
    const line = lineAt(match.index);
    const add = (rule, message) => report(rule, file, line, message);

    const isAnchorButton = name === 'a' && (has('click') || /role="button"/.test(attributes));
    const isPlainButton =
      name === 'button' ||
      name === 'lib-button' ||
      isAnchorButton ||
      (name === 'input' && /type="(button|submit|reset)"/.test(attributes));

    if (isPlainButton && !inModal && !inFilters) {
      if (inRibbon) add('BUTTON', `<${name}> in the ribbon; use a framework-button`);
      else if (inGridSlot)
        add(
          'BUTTON',
          `<${name}> in a grid toolbar; move it to the ribbon (in a child list inside a form: a framework button with iconSize="small")`,
        );
      else add('BUTTON', `<${name}> outside the ribbon`);
    }
    if (/^framework-button/.test(name) && !inRibbon && !inGridSlot && !inModal)
      add('BUTTON', `<${name}> outside the ribbon`);
    if (name === 'lib-ribbon-button' && !isRibbonItem)
      add('BUTTON', '<lib-ribbon-button> does not count as a ribbon group child; use <framework-button>');
    if (name === 'lib-ribbon') add('BUTTON', 'own <lib-ribbon>; publish <ng-template #ribbon> instead');
    if (/^framework-button.*-legacy$/.test(name)) add('CMP', `deprecated <${name}>`);
    if (['div', 'span', 'i', 'tr', 'td', 'li', 'img', 'p'].includes(name) && has('click'))
      add(name === 'tr' ? 'NAV' : 'BUTTON', `clickable <${name}>`);

    if (['select', 'ng-select', 'mat-select', 'p-dropdown', 'p-select', 'datalist'].includes(name))
      add('SELECT', `<${name}>; use lib-catalog-select`);
    if (name === 'lib-catalog-select' && !has('entriesList') && !has('searchEndpoint'))
      add('SELECT', 'lib-catalog-select with neither entriesList nor searchEndpoint');
    if (/^(lib-form-input|lib-form-input-group)$/.test(name) && /type="(select|radio)"/.test(attributes))
      add('SELECT', `<${name}> with a choice type; use lib-catalog-select`);

    if (name === 'input' && !/type="(button|submit|reset|hidden)"/.test(attributes))
      add('CMP', 'native <input>; use lib-form-input-group');
    if (name === 'textarea') add('CMP', 'native <textarea>; use lib-form-input-group type="textarea"');
    if (name === 'table') add('CMP', 'native <table>; use lib-data-grid');
    if (name === 'dialog') add('CMP', 'native <dialog>; use lib-modal');
    if (/^(mat|p|nz|ngb|kendo|dx|ag|clr)-/.test(name)) add('CMP', `<${name}> from another UI library`);
    if (/(^|\s)(\[title\]|\[attr\.title\]|title)=/.test(attributes) && (name === 'lib-button' || !name.includes('-')))
      add('CMP', `native title on <${name}>; use libTooltip`);

    if (RAW_COLOUR.test(attributes.replace(/(^|\s)\[?color\]?="[^"]*"/g, '')))
      add('CODE', `raw colour on <${name}>; use the theme tokens`);

    if (has('routerLink')) add('NAV', 'routerLink bypasses the tabs; use TabService');
    if (name === 'a' && /(^|\s)href="\/(?!\/)/.test(attributes))
      add('NAV', 'link to an application page; use TabService');

    const isField =
      /^(input|select|lib-form-input|lib-form-input-group|lib-catalog-select|lib-date-input|lib-number-input|lib-search-action)$/.test(
        name,
      );
    if (
      hasGrid &&
      !inFilters &&
      !inModal &&
      ((isField && FILTER_WORDS.test(attributes)) ||
        (name === 'select' && !inside((e) => e.name === 'form' || e.name === 'table')))
    ) {
      add('FILTER', `<${name}> looks like a loose grid filter; use framework-button-filters in the ribbon`);
    }
    if (name === 'framework-button-filters' && entry.base !== 'FiltersBase') {
      add('FILTER', 'framework-button-filters outside a FiltersBase component');
    }

    if (!VOID.has(name) && !/\/\s*$/.test(attributes)) {
      stack.push({
        name,
        isRibbon: (name === 'ng-template' && /#ribbon\b/.test(attributes)) || name === 'lib-ribbon',
        isGridSlot: /(^|\s)buttons(?=\s|$)/.test(attributes) && inside((e) => e.name === 'lib-data-grid'),
      });
    }
  }
}

const templates = [...classes.values()].filter((entry) => entry.template !== undefined);
for (const entry of templates) readTemplate(entry);

// ---------------------------------------------------------------------------------------------
// The two views, as the App Showcase builds them. See references/showcase.md.
// ---------------------------------------------------------------------------------------------

const bySelector = new Map(templates.filter((entry) => entry.selector).map((entry) => [entry.selector, entry]));

/** The tags of a template in order, with those of the application's own components in their place. */
function flatten(html, seen = new Set()) {
  return [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g)].flatMap(
    ([, name, attributes]) => {
      const own = bySelector.get(name);
      const inner = own && !seen.has(own) ? flatten(own.template, new Set([...seen, own])) : [];
      return [{ name, attributes }, ...inner];
    },
  );
}

const GOES_BACK =
  /\b(undo|discard|revert|back|close|desfazer|descartar|voltar|fechar)\b|fa-(arrow-left|rotate-left|undo|trash)/i;

function checkLayout(entry) {
  const base = rootBase(entry);
  const add = (message, line = entry.templateLine, file = entry.templateFile) => report('LAYOUT', file, line, message);

  if (base === 'FormView')
    for (const line of entry.editStarts ?? [])
      add('beginEdit() in a form view; a saved record opens read-only and Edit unlocks it', line, entry.file);
  if (entry.template === undefined || !['FormView', 'ListView', 'TabViewList'].includes(base)) return;

  const [, ribbonHtml = ''] = /<ng-template\s[^>]*#ribbon\b[^>]*>([\s\S]*?)<\/ng-template>/.exec(entry.template) ?? [];
  const ribbon = flatten(ribbonHtml);
  const at = (button) => ribbon.findIndex((tag) => tag.name === `framework-button-${button}`);
  const inOrder = (buttons) => {
    const places = buttons.map(at).filter((place) => place >= 0);
    return places.every((place, i) => i === 0 || places[i - 1] < place);
  };
  const content = entry.template.replace(ribbonHtml, '');

  if (/<h[1-3]\b/.test(content)) add('a heading in the page; the tab, breadcrumbs and title bar name it');

  if (base === 'FormView') {
    for (const button of ['edit', 'save']) if (at(button) < 0) add(`no framework-button-${button} in the ribbon`);
    if (at('delete') >= 0) add('Delete on a record; it belongs on the list');
    if (!inOrder(['new', 'edit', 'save'])) add('the order is New, Edit, Save');
    for (const { attributes } of ribbon.filter((tag) => tag.name === 'framework-button')) {
      const word = GOES_BACK.exec(attributes)?.[0];
      if (word)
        add(`a ribbon button with "${word}"; Edit turns into Cancel, Delete is on the list, breadcrumbs go back`);
    }
    const body = flatten(content);
    for (const part of ['lib-group-scroll-spy', 'lib-group-accordion'])
      if (!body.some((tag) => tag.name === part)) add(`a record without <${part}>`);
    return;
  }

  for (const button of ['refresh', 'export']) if (at(button) < 0) add(`no framework-button-${button} in the ribbon`);
  if (base === 'TabViewList' && at('new') >= 0 && at('delete') < 0) add('no framework-button-delete in the ribbon');
  if (!inOrder(['new', 'open-record', 'delete'])) add('the order is New, Open, Delete');
  if (!inOrder(['filters', 'refresh', 'export'])) add('the order is Filter, Refresh, Export');
}

for (const entry of classes.values()) checkLayout(entry);

// ---------------------------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------------------------

const seen = new Set();
const unique = findings.filter((f) => {
  const key = `${f.rule}|${f.file}|${f.line}|${f.message}`;
  return seen.has(key) ? false : seen.add(key);
});
unique.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
pages.sort((a, b) => a.url.localeCompare(b.url));

const components = [...classes.values()]
  .filter((entry) => entry.isComponent)
  .map(({ name, base, selector, file, line, template }) => ({
    name,
    base,
    selector,
    file: short(file),
    line,
    hasTemplate: template !== undefined,
  }));

if (argv.includes('--json')) {
  console.log(JSON.stringify({ pages, components, candidates: unique }, null, 2));
} else {
  console.log(`# Pages (${pages.length})\n`);
  for (const p of pages)
    console.log(`${p.url}  tab=${p.tab}  ${p.component} extends ${p.base ?? '-'}  ${p.file}:${p.line}`);
  console.log(`\n# Components (${components.length})\n`);
  for (const c of components) {
    console.log(
      `${c.name} extends ${c.base ?? '-'}  ${c.file}:${c.line}${c.hasTemplate ? '' : '  (template not read)'}`,
    );
  }
  console.log(`\n# Candidates (${unique.length})\n`);
  for (const f of unique) console.log(`${f.rule.padEnd(7)} ${f.file}:${f.line}  ${f.message}`);
}
