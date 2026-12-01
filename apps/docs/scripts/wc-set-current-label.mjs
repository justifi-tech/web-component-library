/**
 * Sets `versions.current.label` in docusaurus.config.ts, after the outgoing line has
 * been snapshotted. Ported from public-docs/scripts/wc-set-current-label.mjs.
 *
 * Env: MAJOR_MINOR (required)
 * Arg: path to docusaurus.config.ts (default: apps/docs/docusaurus.config.ts)
 */
import fs from 'node:fs';
import path from 'node:path';
import { setCurrentLabel } from './wc-current-label.mjs';
import { configPath as defaultConfigPath } from './paths.mjs';

const configPath = path.resolve(process.argv[2] || defaultConfigPath);
const label = (process.env.MAJOR_MINOR || '').trim();

if (!label) {
  console.error('wc-set-current-label: MAJOR_MINOR is required');
  process.exit(1);
}

const config = fs.readFileSync(configPath, 'utf8');

let next;
try {
  next = setCurrentLabel(config, label);
} catch (err) {
  console.error(`wc-set-current-label: ${err.message}`);
  process.exit(1);
}

fs.writeFileSync(configPath, next);
console.log(`wc-set-current-label: versions.current.label -> ${label}`);
