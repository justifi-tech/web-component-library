/**
 * Single source of truth for reading and writing `versions.current.label` in
 * docusaurus.config.ts.
 *
 * Ported from public-docs/scripts/wc-current-label.mjs. The comment there is worth
 * keeping, because the incident is the reason this file exists at all:
 *
 *   This pattern used to be duplicated inline in .github/workflows/update-wc-docs.yml
 *   with a stricter shape (`label: 'x' } }`). It stopped matching the moment
 *   `banner: 'none'` was added to that object, and String.replace() with no match is
 *   a silent no-op — so the workflow stayed green while the label never moved and the
 *   site advertised a stale "latest" version.
 *
 * Two rules follow, and both are enforced below rather than written down:
 *   1. a write that changes nothing throws;
 *   2. a pattern that matches more than one place throws, because the next edit to
 *      the config is exactly when a loose anchor starts replacing the wrong thing.
 *
 * The public-docs version anchored on `id: 'web-components'` — that plugin instance
 * does not exist here, where the docs are the preset's own. Dropping the anchor is
 * what rule 2 is for.
 */

const LABEL_SOURCE = /(versions:\s*\{[\s\S]*?current:\s*\{[^}]*?\blabel:\s*')([^']*)(')/;

/** @returns {number} how many places the pattern matches */
function countMatches(config) {
  let n = 0;
  let rest = config;
  for (;;) {
    const m = rest.match(LABEL_SOURCE);
    if (!m) return n;
    n += 1;
    rest = rest.slice(m.index + m[0].length);
  }
}

/**
 * @returns {string|null} the current label, or null if the block was not found
 * @throws if the pattern matches in more than one place
 */
export function readCurrentLabel(config) {
  const n = countMatches(config);
  if (n === 0) return null;
  if (n > 1) {
    throw new Error(
      `versions.current.label matched ${n} places in docusaurus.config.ts — ` +
        'the pattern is no longer specific enough to write through',
    );
  }
  return config.match(LABEL_SOURCE)[2];
}

/**
 * @returns {string} the config with the label replaced
 * @throws if the block is missing, ambiguous, or the write would be a no-op
 */
export function setCurrentLabel(config, label) {
  const current = readCurrentLabel(config);
  if (current === null) {
    throw new Error('could not find versions.current.label in docusaurus.config.ts');
  }
  // Function replacer: a string replacement would reinterpret $-sequences.
  const next = config.replace(LABEL_SOURCE, (_, before, _old, after) => `${before}${label}${after}`);
  if (next === config && current !== label) {
    throw new Error(`label replace was a no-op (wanted '${label}', found '${current}')`);
  }
  return next;
}

/** @returns {string} `major.minor` for a semver, with any leading `v` dropped */
export function majorMinor(version) {
  const parts = String(version).trim().replace(/^v/i, '').split('.').filter(Boolean);
  return parts.length >= 2 ? `${parts[0]}.${parts[1]}` : (parts[0] ?? '');
}
