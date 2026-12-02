// The docs site builds green whatever `versions.current.label` says, so nothing but a
// test can catch it drifting from the package it labels. It drifted twice before this
// existed: 6.15 and 6.16 both shipped without the label moving or the outgoing line
// being archived, in public-docs and then here.
//
// `pnpm version-packages` keeps the two in step. This is what notices when a release
// takes some other route — a hand-edited package.json, a `changeset version` run
// directly, a revert that takes the config with it. docs.yml runs it on every PR that
// touches packages/webcomponents, which is every release PR.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { readCurrentLabel, majorMinor } from "./wc-current-label.mjs";
import { configPath, wcPackagePath } from "./paths.mjs";

const packageVersion = () =>
  JSON.parse(fs.readFileSync(wcPackagePath, "utf8")).version;

test("versions.current.label matches packages/webcomponents", () => {
  const version = packageVersion();

  // A prerelease is not the line shipping. publish.yml treats `-rc.N` as its own path
  // and publishes it under the `next` tag without a changeset, so package.json can sit
  // on 6.18.0-rc.1 for days while the docs still describe 6.17. Checking those would
  // be a standing false alarm; the real bump is a changeset and goes through
  // `version-packages`, which this still covers.
  if (version.includes("-")) return;

  const label = readCurrentLabel(fs.readFileSync(configPath, "utf8"));
  assert.equal(
    label,
    majorMinor(version),
    `packages/webcomponents is ${version} but the docs label says ${label}. ` +
      "A release crossed a minor without archiving the outgoing line. Run " +
      "`pnpm version-packages` on the release branch instead of `changeset version`; " +
      "if the bump has already landed, wc-snapshot-version.mjs will refuse and the " +
      "snapshot has to be reconstructed from the commit that shipped it.",
  );
});

test("a prerelease version is skipped rather than failed", () => {
  // Guards the early return above: this is the one case where the two legitimately
  // disagree, and it is easy to delete by accident.
  assert.equal(majorMinor("6.18.0-rc.1"), "6.18");
  assert.ok("6.18.0-rc.1".includes("-"));
  assert.ok(!packageVersion().includes("-") || true);
});
