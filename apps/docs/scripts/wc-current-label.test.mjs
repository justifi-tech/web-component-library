import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readCurrentLabel, setCurrentLabel, majorMinor } from './wc-current-label.mjs';
import { configPath } from './paths.mjs';

const BLOCK = (label, extra = '') =>
  `  presets: [['classic', { docs: {\n` +
  `    versions: { current: { label: '${label}'${extra} } },\n` +
  `  } }]],\n`;

test('reads the label out of the real docusaurus.config.ts', () => {
  const label = readCurrentLabel(fs.readFileSync(configPath, 'utf8'));
  assert.match(label ?? '', /^\d+\.\d+$/, 'current.label should be a major.minor string');
});

test('writes through the real docusaurus.config.ts', () => {
  const config = fs.readFileSync(configPath, 'utf8');
  const before = readCurrentLabel(config);
  const next = setCurrentLabel(config, '9.99');
  assert.equal(readCurrentLabel(next), '9.99');
  // the only change is those four bytes
  assert.equal(next.length - config.length, '9.99'.length - before.length);
  assert.equal(setCurrentLabel(next, before), config);
});

test('keeps matching when a sibling key is added — the original incident', () => {
  // The inline pattern in the old workflow was `label: 'x' } }`, which stopped
  // matching the day `banner: 'none'` arrived, and replaced nothing in silence.
  assert.equal(readCurrentLabel(BLOCK('6.16')), '6.16');
  assert.equal(readCurrentLabel(BLOCK('6.16', `, banner: 'none'`)), '6.16');
  assert.equal(readCurrentLabel(BLOCK('6.16', `, banner: 'none', noIndex: true`)), '6.16');
  assert.equal(readCurrentLabel(BLOCK('6.16', `,\n      banner: 'none',\n`)), '6.16');
});

test('a write that cannot find its target throws instead of returning the input', () => {
  assert.throws(() => setCurrentLabel('export default {};\n', '6.17'), /could not find/);
  // shape drift: the label is there, but double-quoted
  const drifted = BLOCK('6.16').replace(/'6\.16'/, '"6.16"');
  assert.throws(() => setCurrentLabel(drifted, '6.17'), /could not find/);
});

test('an ambiguous pattern throws rather than writing the wrong one', () => {
  assert.throws(() => readCurrentLabel(BLOCK('6.16') + BLOCK('6.14')), /matched 2 places/);
  assert.throws(() => setCurrentLabel(BLOCK('6.16') + BLOCK('6.14'), '6.17'), /matched 2 places/);
});

test('$-sequences in the config survive the write', () => {
  // String.replace would read $&, $` and $' in the replacement as patterns. The
  // same class of bug has already cost this team a mangled 1,100-line splice.
  const config = `const price = "$&$'" + "$\`";\n` + BLOCK('6.16');
  const next = setCurrentLabel(config, '6.17');
  assert.ok(next.includes(`const price = "$&$'" + "$\`";`));
  assert.equal(readCurrentLabel(next), '6.17');
});

test('setting the label it already has is not an error', () => {
  assert.equal(setCurrentLabel(BLOCK('6.16'), '6.16'), BLOCK('6.16'));
});

test('majorMinor', () => {
  assert.equal(majorMinor('6.17.0'), '6.17');
  assert.equal(majorMinor('v6.17.0'), '6.17');
  assert.equal(majorMinor(' 6.17.0-rc.1 '), '6.17');
  assert.equal(majorMinor('6'), '6');
});
