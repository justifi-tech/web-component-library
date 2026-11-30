/**
 * Compares an incoming @justifi/webcomponents semver to `versions.current.label` in
 * docusaurus.config.ts, and says whether the outgoing line needs archiving first.
 *
 * Ported from public-docs/scripts/wc-version-gate.mjs. There, the version arrived in a
 * repository_dispatch payload from this repo. Here the two live together, so WC_VERSION
 * is the version that is *about to* ship — read it from the changeset, not from
 * packages/webcomponents/package.json, which still holds the outgoing version at the
 * point this has to run. See wc-snapshot-version.mjs for why that ordering matters.
 *
 * Env: WC_VERSION (required), GITHUB_OUTPUT (optional, set by Actions)
 * Arg: path to docusaurus.config.ts (default: apps/docs/docusaurus.config.ts)
 */
import fs from 'node:fs';
import path from 'node:path';
import { readCurrentLabel, majorMinor } from './wc-current-label.mjs';
import { configPath as defaultConfigPath } from './paths.mjs';

const configPath = path.resolve(process.argv[2] || defaultConfigPath);
const wcVersionRaw = process.env.WC_VERSION;

if (!wcVersionRaw) {
  console.error('wc-version-gate: WC_VERSION is required');
  process.exit(1);
}

const config = fs.readFileSync(configPath, 'utf8');

let currentLabel;
try {
  currentLabel = readCurrentLabel(config);
} catch (err) {
  console.error(`wc-version-gate: ${err.message}`);
  process.exit(1);
}

if (currentLabel === null) {
  console.error('wc-version-gate: could not find versions.current.label in docusaurus.config.ts');
  process.exit(1);
}

const incomingMajorMinor = majorMinor(wcVersionRaw);
const shouldSnapshot = incomingMajorMinor !== currentLabel;

const result = {
  major_minor: incomingMajorMinor,
  should_snapshot: shouldSnapshot,
  current_label: currentLabel,
};

const ghOutput = process.env.GITHUB_OUTPUT;
if (ghOutput) {
  fs.appendFileSync(
    ghOutput,
    Object.entries(result)
      .map(([k, v]) => `${k}=${v}`)
      .join('\n') + '\n',
  );
} else {
  console.log(JSON.stringify(result, null, 2));
}
