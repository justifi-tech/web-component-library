// Frozen at 6.14.5 — the version this snapshot documents.
//
// The original resolved it with `import wcPackage from '@justifi/webcomponents/package.json'`,
// which worked in public-docs only because sync-wc-docs.mjs ran an install inside every
// snapshot so each one had its own pinned copy (184 MB per version, 11 MB of it tracked).
// In this monorepo that specifier resolves to the workspace package, so every snapshot would
// advertise the current version and hand readers a CDN URL for a build its pages do not
// describe. Production serves 6.14.5 here; a snapshot's version is a constant, so it is written
// as one. Pin came from this version's own package.json, which is dropped on the way across.
export const getWebcomponentsVersion = () => '6.14.5';
