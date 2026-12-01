/**
 * Archives the outgoing docs line and moves `versions.current.label` to the incoming
 * one. This is the ordering half of the port: in public-docs it lived as step order
 * plus a comment in .github/workflows/update-wc-docs.yml, and the incident it exists
 * to prevent was a snapshot taken after the sync, which archived the incoming docs
 * under the outgoing label. A comment cannot stop someone reordering steps, so here
 * the ordering is a precondition the script checks and refuses to proceed without.
 *
 * Run it BEFORE `changeset version`:
 *
 *   WC_VERSION=6.17.0 node apps/docs/scripts/wc-snapshot-version.mjs --dry-run
 *   WC_VERSION=6.17.0 node apps/docs/scripts/wc-snapshot-version.mjs
 *   pnpm version-packages
 *
 * Why that order. `docusaurus docs:version` copies `docs/` as it stands, and two
 * things in there describe the *installed* component package rather than the prose:
 * `docs.json` / `component-tree.json`, which are generated from
 * packages/webcomponents, and `helpers/version.js`, which reads its version. Once the
 * bump lands, all three describe the incoming version, and snapshotting then files the
 * incoming line under the outgoing label — green build, no warning, wrong archive.
 *
 * Env: WC_VERSION (required) — the version about to ship.
 * Flags: --dry-run
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { readCurrentLabel, setCurrentLabel, majorMinor } from './wc-current-label.mjs';
import { siteDir, repoRoot, configPath, wcPackagePath } from './paths.mjs';

const dryRun = process.argv.includes('--dry-run');
const incoming = (process.env.WC_VERSION || '').trim();
const say = (msg) => console.log(`wc-snapshot-version:${dryRun ? ' [dry-run]' : ''} ${msg}`);

function die(msg) {
  console.error(`wc-snapshot-version: ${msg}`);
  process.exit(1);
}

if (!incoming) die('WC_VERSION is required');

const config = fs.readFileSync(configPath, 'utf8');
const currentLabel = readCurrentLabel(config);
if (currentLabel === null) die('could not find versions.current.label in docusaurus.config.ts');

const incomingLabel = majorMinor(incoming);
if (incomingLabel === currentLabel) {
  say(`current.label is already ${currentLabel}; nothing to archive`);
  process.exit(0);
}

// The ordering precondition. packages/webcomponents must still hold the outgoing
// version, because that is what the files about to be archived were generated from.
const onDisk = JSON.parse(fs.readFileSync(wcPackagePath, 'utf8')).version;
const onDiskLabel = majorMinor(onDisk);
if (onDiskLabel !== currentLabel) {
  die(
    `packages/webcomponents is ${onDisk} but current.label is ${currentLabel}. ` +
      'The bump has already landed, so docs.json, component-tree.json and ' +
      'helpers/version.js all describe the incoming line — archiving now would file ' +
      `it under ${currentLabel}. Snapshot before \`changeset version\`, not after.`,
  );
}

// docs.json is generated and gitignored; without it the archive has no props or parts
// tables, and the gap only shows up as a build failure much later.
const docsJson = path.join(repoRoot, 'docs', 'docs.json');
if (!fs.existsSync(docsJson)) {
  die(`${path.relative(repoRoot, docsJson)} is missing — run \`pnpm build\` before snapshotting`);
}

const target = path.join(siteDir, 'versioned_docs', `version-${currentLabel}`);
if (fs.existsSync(target)) die(`${path.relative(repoRoot, target)} already exists`);

say(`archiving the ${currentLabel} line, then moving current.label to ${incomingLabel}`);

if (dryRun) {
  say(`would run: docusaurus docs:version ${currentLabel}`);
  say(`would freeze ${path.relative(repoRoot, target)}/helpers/version.js at ${onDisk}`);
  say(`would write current.label = ${incomingLabel}`);
  // Prove the write is real and reversible without touching the file.
  setCurrentLabel(config, incomingLabel);
  say('label write checked (throws on a no-op)');
  process.exit(0);
}

execFileSync('pnpm', ['exec', 'docusaurus', 'docs:version', currentLabel], {
  cwd: siteDir,
  stdio: 'inherit',
});

// `docusaurus docs:version` copies the whole of `docs/`, and `docs/` is still a
// publishable package: package.json, turbo.json, dist/, node_modules, scripts/,
// .npmignore, a .turbo cache. None of that is documentation, the 6.13 and 6.14
// snapshots carry none of it, and an archive is forever. Task 3.10 cleans `docs/`
// itself up; this has to hold either way.
//
// Allowlist, not blocklist: a file type nobody anticipated should break the build
// loudly rather than be archived in silence.
const KEEP_FILE = /(\.mdx|\.md|\.css|_category_\.json|docs\.json|component-tree\.json|LICENSE)$/;
const KEEP_WHOLE = new Set(['helpers', 'mocks']); // imported by the pages, not pages
const DROP_OUTRIGHT = new Set(['node_modules', 'dist', '.turbo']); // large, never content

const pruned = [];
function prune(dir, prefix = '') {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = prefix + entry.name;
    if (!prefix && KEEP_WHOLE.has(entry.name)) continue;
    const isDir = entry.isDirectory() && !entry.isSymbolicLink();
    if (!prefix && DROP_OUTRIGHT.has(entry.name)) {
      fs.rmSync(full, { recursive: true, force: true });
      pruned.push(rel + '/');
    } else if (isDir) {
      prune(full, rel + '/');
      if (fs.readdirSync(full).length === 0) fs.rmSync(full, { recursive: true, force: true });
    } else if (!KEEP_FILE.test(entry.name)) {
      fs.rmSync(full, { force: true });
      pruned.push(rel);
    }
  }
}

prune(target);
if (pruned.length) say(`pruned from the archive: ${pruned.sort().join(', ')}`);

// A fresh snapshot carries docs/helpers/version.js, which resolves
// @justifi/webcomponents/package.json — in this monorepo that is the workspace
// package, so the archive would advertise whatever ships next instead of the version
// it documents. Freeze it here, or every future snapshot reopens the hole that
// task 3.6 had to close by hand on 6.13 and 6.14.
const frozen = path.join(target, 'helpers', 'version.js');
fs.writeFileSync(
  frozen,
  `// Frozen at ${onDisk} — the version this snapshot documents. Written by\n` +
    `// apps/docs/scripts/wc-snapshot-version.mjs; see that file for why it is a literal.\n` +
    `export const getWebcomponentsVersion = () => '${onDisk}';\n`,
);
say(`froze ${path.relative(repoRoot, frozen)} at ${onDisk}`);

fs.writeFileSync(configPath, setCurrentLabel(config, incomingLabel));
say(`current.label -> ${incomingLabel}`);
