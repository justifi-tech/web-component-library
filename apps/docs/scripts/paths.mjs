/** Shared paths for the version-bump scripts. */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** apps/docs/scripts — these scripts spawn one another */
export const scriptsDir = path.dirname(fileURLToPath(import.meta.url));

/** apps/docs */
export const siteDir = path.resolve(scriptsDir, '..');
/** the repo root */
export const repoRoot = path.resolve(siteDir, '..', '..');
/** the config that carries versions.current.label */
export const configPath = path.join(siteDir, 'docusaurus.config.ts');
/** the package whose version the docs describe */
export const wcPackagePath = path.join(repoRoot, 'packages', 'webcomponents', 'package.json');
/** the documentation source the site reads (docusaurus `docs.path`) */
export const docsDir = path.join(repoRoot, 'docs');
