#!/usr/bin/env node
/**
 * Keeps the mock fixture layer out of the first-paint bundle.
 *
 * Every mock module (`src/api/**` files named like `*mock*`) is imported by app
 * code through a generated "lazy" twin in `src/api/lazy-mock/`. The twin exports
 * the same names as live `let` bindings that stay unset until
 * `loadMockFixtures()` dynamically imports the real module and binds it. Mock
 * modules are only loaded when fallback is on: dev, force-mock builds, the
 * emergency env flag, or an anonymous Studio preview.
 *
 * Usage (from packages/tahti-web):
 *   node scripts/generate-lazy-mock.mjs          regenerate lazy twins + loader, rewrite importers
 *   node scripts/generate-lazy-mock.mjs --check  exit 1 when the generated files are stale
 *
 * The mock set is pinned in `scripts/lazy-mock-modules.json` so regeneration is
 * stable after the importers have been rewritten.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'src');
const apiDir = path.join(srcDir, 'api');
const lazyDir = path.join(apiDir, 'lazy-mock');
const manifestPath = path.join(root, 'scripts', 'lazy-mock-modules.json');
const checkOnly = process.argv.includes('--check');

/** Exports that run at import time in app code; calls before loading are queued. */
const DEFERRED = new Set(['onMockOverridesReset']);

/**
 * Functions that are safe to call before the mock layer loads, because the real
 * one returns its input when no override is set. Some modules call them at load
 * time (announcements.ts seeds its mock clips with mockFixture), so they must not
 * throw while the layer is unloaded.
 */
const PASSTHROUGH = new Map([
  ['mockFixture', '(...args: unknown[]) => args[1]'],
]);

const parsed = ts.getParsedCommandLineOfConfigFile(
  path.join(root, 'tsconfig.json'),
  {},
  { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => undefined },
);
if (!parsed) {
  throw new Error('could not read tsconfig.json');
}
const compilerOptions = parsed.options;

const isMockish = (spec) => /mock/i.test(spec);
const isTestOrStory = (file) => /\.(test|stories)\.tsx?$/.test(file);
const isLazyFile = (file) => file.startsWith(lazyDir + path.sep);
const posix = (p) => p.split(path.sep).join('/');

function resolveSpecifier(fromFile, spec) {
  const resolved = ts.resolveModuleName(
    spec,
    fromFile,
    compilerOptions,
    ts.sys,
  ).resolvedModule;
  return resolved && !resolved.isExternalLibraryImport
    ? path.normalize(resolved.resolvedFileName)
    : null;
}

function listSourceFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listSourceFiles(full));
    } else if (/\.tsx?$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

/** Relative import specifiers from every app (non-test, non-story) source file. */
function appImportSites() {
  const sites = [];
  for (const file of listSourceFiles(srcDir)) {
    if (isTestOrStory(file) || isLazyFile(file)) {
      continue;
    }
    const text = fs.readFileSync(file, 'utf8');
    const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    sf.forEachChild(function visit(node) {
      if (
        (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier)
      ) {
        const spec = node.moduleSpecifier.text;
        if (spec.startsWith('.') && isMockish(spec)) {
          const target = resolveSpecifier(file, spec);
          if (target && /\.tsx?$/.test(target) && !isLazyFile(target)) {
            sites.push({ file, node, target });
          }
        }
      }
    });
  }
  return sites;
}

function loadMockSet() {
  if (fs.existsSync(manifestPath)) {
    return JSON.parse(fs.readFileSync(manifestPath, 'utf8')).map((rel) =>
      path.join(root, rel),
    );
  }
  const found = new Set();
  for (const site of appImportSites()) {
    if (
      site.node.importClause?.isTypeOnly ||
      site.node.exportClause?.isTypeOnly
    ) {
      continue;
    }
    found.add(site.target);
  }
  const list = [...found].map((abs) => posix(path.relative(root, abs))).sort();
  fs.writeFileSync(manifestPath, `${JSON.stringify(list, null, 2)}\n`);
  return list.map((rel) => path.join(root, rel));
}

const mockSet = loadMockSet();
const mockSetSet = new Set(mockSet);
for (const file of mockSet) {
  if (!file.startsWith(apiDir + path.sep)) {
    throw new Error(`mock module outside src/api: ${file}`);
  }
}

const program = ts.createProgram({
  rootNames: mockSet,
  options: compilerOptions,
});
const checker = program.getTypeChecker();

const flatName = (file) =>
  posix(path.relative(apiDir, file))
    .replace(/\.tsx?$/, '')
    .replace(/\//g, '__');
const lazyFileFor = (file) => path.join(lazyDir, `${flatName(file)}.ts`);

function relImport(fromFile, targetNoExt) {
  let rel = posix(path.relative(path.dirname(fromFile), targetNoExt));
  if (!rel.startsWith('.')) {
    rel = `./${rel}`;
  }
  return rel;
}

/** Export table for one mock module, resolved through re-exports. */
function exportTable(file) {
  const sf = program.getSourceFile(file);
  if (!sf) {
    throw new Error(`no source file for ${file}`);
  }
  const moduleSymbol = checker.getSymbolAtLocation(sf);
  const values = [];
  const outsideValueReexports = new Map();
  for (const sym of checker.getExportsOfModule(moduleSymbol)) {
    const target =
      sym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym;
    const origin = target.declarations?.[0]?.getSourceFile().fileName;
    const originFile = origin ? path.normalize(origin) : file;
    const isValue = (target.flags & ts.SymbolFlags.Value) !== 0;
    if (!isValue) {
      continue;
    } // types come through `export type *`
    if (originFile !== file && !mockSetSet.has(originFile)) {
      outsideValueReexports.set(sym.name, originFile);
      continue;
    }
    const decl = target.valueDeclaration;
    const isFunction =
      DEFERRED.has(sym.name) ||
      (target.flags & ts.SymbolFlags.Function) !== 0 ||
      (decl &&
        ts.isVariableDeclaration(decl) &&
        decl.initializer &&
        (ts.isArrowFunction(decl.initializer) ||
          ts.isFunctionExpression(decl.initializer)));
    values.push({
      name: sym.name,
      isFunction,
      deferred: DEFERRED.has(sym.name),
    });
  }
  return { values, outsideValueReexports };
}

const tables = new Map(mockSet.map((file) => [file, exportTable(file)]));

/** Whether a twin has values or deferred calls to bind (plain functions need none). */
function hasBind(file) {
  return tables.get(file).values.some((v) => !v.isFunction || v.deferred);
}

function renderLazy(file) {
  const { values } = tables.get(file);
  const real = relImport(lazyFileFor(file), file.replace(/\.tsx?$/, ''));
  const id = flatName(file);
  // Mutable value exports (`export let`) are reassigned only inside the real
  // module, and importers read the twin's binding. So the twin copies them again
  // after each call through it, and when it binds.
  const syncs = values
    .filter((v) => !v.isFunction && !v.deferred)
    .map((v) => v.name);
  const hasDelegate = values.some((v) => v.isFunction && !v.deferred);
  // Re-sync only matters for the twin functions that call into the real module.
  const hasSync = syncs.length > 0 && hasDelegate;
  const runtimeImports = [
    ...(hasBind(file) || hasSync ? ['realModule'] : []),
    ...(hasDelegate ? ['delegate'] : []),
  ];
  const lines = [
    '// Generated by scripts/generate-lazy-mock.mjs. Do not edit by hand.',
    `import type * as Real from '${real}';`,
    `import { ${runtimeImports.join(', ')} } from './runtime';`,
    '',
    `export type * from '${real}';`,
    '',
    `const ID = '${id}';`,
    '',
  ];
  const assigns = [];
  const replays = [];
  if (hasSync) {
    lines.push(
      '/** Copies the mutable exports from the latest real module. */',
      'function __sync(): void {',
      '  const real = realModule(ID) as typeof Real | undefined;',
      '  if (!real) {',
      '    return;',
      '  }',
      ...syncs.map((name) => `  ${name} = real.${name};`),
      '}',
      '',
    );
  }
  const after = hasSync ? '__sync' : 'undefined';
  for (const { name, isFunction, deferred } of values) {
    if (deferred) {
      lines.push(
        `const __deferred_${name}: unknown[][] = [];`,
        `export let ${name}: typeof Real.${name} = ((...args: unknown[]) => {`,
        `  __deferred_${name}.push(args);`,
        '  return () => undefined;',
        `}) as unknown as typeof Real.${name};`,
      );
      assigns.push(`  ${name} = real.${name};`);
      replays.push(
        `  for (const args of __deferred_${name}.splice(0)) {`,
        `    (real.${name} as unknown as (...a: unknown[]) => unknown)(...args);`,
        '  }',
      );
    } else if (isFunction) {
      const fallback = PASSTHROUGH.get(name);
      const fallbackArg = fallback ? `, ${fallback}` : '';
      lines.push(
        `export const ${name}: typeof Real.${name} = delegate(ID, '${name}', ${after}${fallbackArg}) as unknown as typeof Real.${name};`,
      );
    } else {
      lines.push(
        `export let ${name}: typeof Real.${name} = undefined as unknown as typeof Real.${name};`,
      );
      assigns.push(`  ${name} = real.${name};`);
    }
  }
  if (assigns.length > 0 || replays.length > 0) {
    lines.push(
      '',
      'export function __bind(real: typeof Real): void {',
      ...assigns,
      ...replays,
      '}',
      '',
      '// Bind at evaluation when the real module is already loaded, so a graph that',
      '// evaluates later (a test module reset) starts from the same values.',
      'const __loaded = realModule(ID);',
      'if (__loaded) {',
      '  __bind(__loaded as typeof Real);',
      '}',
      '',
    );
  }
  return lines.join('\n');
}

function renderIndex() {
  const reals = [];
  const bindable = [];
  mockSet.forEach((file, i) => {
    reals.push(
      `import('${relImport(lazyFileFor(file), file.replace(/\.tsx?$/, ''))}')`,
    );
    if (hasBind(file)) {
      bindable.push({ file, i, twin: `t${bindable.length}` });
    }
  });
  const mNames = mockSet.map((_, i) => `m${i}`).join(', ');
  const register = mockSet.map(
    (file, i) => `  registerRealModule('${flatName(file)}', m${i});`,
  );
  const twinImports = bindable.map(
    ({ file }) => `    import('./${flatName(file)}'),`,
  );
  const tNames = bindable.map(({ twin }) => twin).join(', ');
  const binds = bindable.map(({ i, twin }) => `  ${twin}.__bind(m${i});`);
  return [
    '// Generated by scripts/generate-lazy-mock.mjs. Do not edit by hand.',
    '',
    "import { registerRealModule } from './runtime';",
    '',
    '/**',
    ' * Loads every mock fixture module and registers it, then binds the lazy twins',
    ' * that hold mutable values. Resolves once the mock layer is live. Call before',
    ' * any mock fallback can run.',
    ' *',
    ' * Safe to call again (tests call it before each test). The twins are imported',
    ' * here too: after a module reset the twins of the new module graph bind to',
    ' * the same registered instances. In the app both are already loaded.',
    ' */',
    'export async function loadMockFixtures(): Promise<void> {',
    `  const [${mNames}] = await Promise.all([`,
    ...reals.map((r) => `    ${r},`),
    '  ]);',
    ...register,
    `  const [${tNames}] = await Promise.all([`,
    ...twinImports,
    '  ]);',
    ...binds,
    '}',
    '',
  ].join('\n');
}

const RUNTIME = `/**
 * Shared state for the lazy mock twins. Not generated.
 *
 * The latest real modules live on globalThis. A twin function calls into the
 * registry at call time, so every module graph (tests reset modules) reaches the
 * instance that loadMockFixtures() registered last.
 */
const REGISTRY = Symbol.for('tahti-web.lazy-mock');

type Registry = Record<string, unknown>;

function registry(): Registry {
  const host = globalThis as unknown as Record<symbol, Registry | undefined>;
  host[REGISTRY] ??= {};
  return host[REGISTRY];
}

/** Records the latest real instance of a mock module and returns it. */
export function registerRealModule<T>(id: string, mod: T): T {
  registry()[id] = mod;
  return mod;
}

/** The latest real instance of a mock module, once the layer is loaded. */
export function realModule(id: string): unknown {
  return registry()[id];
}

/**
 * A twin function that calls the latest real instance. Before the layer loads it
 * throws, unless a fallback is given (for functions that are safe to call early).
 * after runs once the call returns, to re-sync mutable exports; for a promise
 * it runs when the promise settles.
 */
export function delegate(
  id: string,
  name: string,
  after?: () => void,
  fallback?: (...args: unknown[]) => unknown,
): (...args: unknown[]) => unknown {
  return (...args: unknown[]) => {
    const real = realModule(id) as Record<string, unknown> | undefined;
    if (!real) {
      if (fallback) {
        return fallback(...args);
      }
      throw new Error(
        name + ' needs the mock fixtures, which are not loaded (call loadMockFixtures() first)',
      );
    }
    const out = (real[name] as (...a: unknown[]) => unknown)(...args);
    after?.();
    if (after && out instanceof Promise) {
      out.then(after, after);
    }
    return out;
  };
}
`;

/** Rewrites an import/export declaration so names resolve to the right module. */
function rewriteSite(site) {
  const { file, node, target } = site;
  const text = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const lazyPath = relImport(file, lazyFileFor(target).replace(/\.ts$/, ''));
  const table = tables.get(target);

  if (ts.isImportDeclaration(node)) {
    const clause = node.importClause;
    if (!clause || clause.isTypeOnly) {
      return null;
    }
    if (clause.name) {
      throw new Error(`default import from mock in ${file}`);
    }
    const bindings = clause.namedBindings;
    if (!bindings) {
      return null;
    }
    if (ts.isNamespaceImport(bindings)) {
      if (table.outsideValueReexports.size) {
        throw new Error(`namespace import of ${target} needs manual split`);
      }
      return {
        start: node.getStart(sf),
        end: node.end,
        text: `import * as ${bindings.name.text} from '${lazyPath}';`,
      };
    }
    const lazyNames = [];
    const originGroups = new Map();
    for (const el of bindings.elements) {
      const importedName = (el.propertyName ?? el.name).text;
      const local = el.name.text;
      const specText = el.propertyName
        ? `${el.propertyName.text} as ${local}`
        : local;
      if (el.isTypeOnly) {
        lazyNames.push(`type ${specText}`);
        continue;
      }
      const origin = table.outsideValueReexports.get(importedName);
      if (origin) {
        const originPath = relImport(file, origin.replace(/\.tsx?$/, ''));
        if (!originGroups.has(originPath)) {
          originGroups.set(originPath, []);
        }
        originGroups.get(originPath).push(specText);
      } else {
        lazyNames.push(specText);
      }
    }
    const parts = [];
    if (lazyNames.length) {
      parts.push(`import { ${lazyNames.join(', ')} } from '${lazyPath}';`);
    }
    for (const [p, names] of originGroups) {
      parts.push(`import { ${names.join(', ')} } from '${p}';`);
    }
    return { start: node.getStart(sf), end: node.end, text: parts.join('\n') };
  }

  // ExportDeclaration
  if (node.isTypeOnly) {
    return null;
  }
  if (!node.exportClause) {
    if (table.outsideValueReexports.size) {
      throw new Error(`export * from ${target} needs manual split`);
    }
    return {
      start: node.getStart(sf),
      end: node.end,
      text: `export * from '${lazyPath}';`,
    };
  }
  if (ts.isNamespaceExport(node.exportClause)) {
    throw new Error(`export * as from mock in ${file}`);
  }
  const lazyNames = [];
  const originGroups = new Map();
  for (const el of node.exportClause.elements) {
    const importedName = (el.propertyName ?? el.name).text;
    const exported = el.name.text;
    const specText = el.propertyName
      ? `${el.propertyName.text} as ${exported}`
      : exported;
    if (el.isTypeOnly) {
      lazyNames.push(`type ${specText}`);
      continue;
    }
    const origin = table.outsideValueReexports.get(importedName);
    if (origin) {
      const originPath = relImport(file, origin.replace(/\.tsx?$/, ''));
      if (!originGroups.has(originPath)) {
        originGroups.set(originPath, []);
      }
      originGroups.get(originPath).push(specText);
    } else {
      lazyNames.push(specText);
    }
  }
  const parts = [];
  if (lazyNames.length) {
    parts.push(`export { ${lazyNames.join(', ')} } from '${lazyPath}';`);
  }
  for (const [p, names] of originGroups) {
    parts.push(`export { ${names.join(', ')} } from '${p}';`);
  }
  return { start: node.getStart(sf), end: node.end, text: parts.join('\n') };
}

const prettier = await import('prettier');
const outputs = new Map();
outputs.set(path.join(lazyDir, 'runtime.ts'), RUNTIME);
outputs.set(path.join(lazyDir, 'index.ts'), renderIndex());
for (const file of mockSet) {
  outputs.set(lazyFileFor(file), renderLazy(file));
}

const edits = new Map();
for (const site of appImportSites()) {
  if (mockSetSet.has(site.file)) {
    continue;
  }
  const edit = rewriteSite(site);
  if (!edit) {
    continue;
  }
  if (!edits.has(site.file)) {
    edits.set(site.file, []);
  }
  edits.get(site.file).push(edit);
}
for (const [file, list] of edits) {
  let text = fs.readFileSync(file, 'utf8');
  for (const edit of list.sort((a, b) => b.start - a.start)) {
    text = text.slice(0, edit.start) + edit.text + text.slice(edit.end);
  }
  outputs.set(file, text);
}

let stale = false;
for (const [file, raw] of outputs) {
  const config = (await prettier.resolveConfig(file)) ?? {};
  const content = await prettier.format(raw, { ...config, filepath: file });
  const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  if (current === content) {
    continue;
  }
  stale = true;
  if (!checkOnly) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  }
}
if (checkOnly && stale) {
  console.error(
    'lazy mock files are stale; run node scripts/generate-lazy-mock.mjs',
  );
  process.exit(1);
}
console.log(
  `lazy-mock: ${mockSet.length} mock modules, ${edits.size} importers rewritten${checkOnly ? ' (check)' : ''}`,
);
