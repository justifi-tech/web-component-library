/**
 * The thing that calls the version machinery.
 *
 * 3.7 ported `wc-version-gate.mjs` and `wc-snapshot-version.mjs` and proved they work.
 * Nothing invoked them, so a release crossed a minor without archiving the outgoing
 * docs line — twice before this landed. 6.15 and 6.16 were never cut, in public-docs
 * or here, and the live site's version dropdown sat a minor behind the package.
 *
 * This runs as the first half of `pnpm version-packages`:
 *
 *   "version-packages": "node apps/docs/scripts/wc-prepare-docs-version.mjs && changeset version"
 *
 * The `&&` is the whole design. `changeset version` is the moment the package version
 * moves, and `wc-snapshot-version.mjs` refuses to archive once it has — so the only
 * safe place for this is immediately before, in the same command, where a non-zero
 * exit stops the bump instead of leaving half a release behind.
 *
 * It reads the incoming version from the pending changesets rather than from
 * packages/webcomponents/package.json, which still holds the outgoing one here. That
 * is the same reason `wc-version-gate.mjs` takes WC_VERSION from a payload.
 *
 * Flags: --dry-run (passed through to the snapshot script)
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { readCurrentLabel, majorMinor } from "./wc-current-label.mjs";
import { configPath, repoRoot, scriptsDir } from "./paths.mjs";

const WC_PACKAGE = "@justifi/webcomponents";
const dryRun = process.argv.includes("--dry-run");
const say = (msg) =>
  console.log(`wc-prepare-docs-version:${dryRun ? " [dry-run]" : ""} ${msg}`);

function die(msg) {
  console.error(`wc-prepare-docs-version: ${msg}`);
  process.exit(1);
}

/** Pending changeset files, ignoring changesets' own config and readme. */
function pendingChangesets() {
  const dir = path.join(repoRoot, ".changeset");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md") && f.toLowerCase() !== "readme.md");
}

/**
 * What `changeset version` is about to write for the component package, or null when
 * nothing is pending. `--output` is resolved against cwd, so this runs from the repo
 * root and cleans up after itself.
 */
function incomingVersion() {
  // `changeset status` exits non-zero when packages have changed and no changeset
  // covers them — a legitimate state to be in while editing, and one where
  // `changeset version` is about to refuse anyway, with a better message than
  // anything this script could relay. Answering it here would turn that into a
  // confusing failure from the docs machinery. Any OTHER status failure is fatal:
  // a gate that quietly skips itself is the bug this file exists to remove.
  if (pendingChangesets().length === 0) return null;

  const name = `.changeset-status-${process.pid}.json`;
  const full = path.join(repoRoot, name);
  try {
    execFileSync("pnpm", ["exec", "changeset", "status", `--output=${name}`], {
      cwd: repoRoot,
      stdio: "pipe",
    });
  } catch (err) {
    die(
      `\`changeset status\` failed:\n${err.stderr?.toString() ?? err.message}`,
    );
  }
  try {
    const status = JSON.parse(fs.readFileSync(full, "utf8"));
    return (
      status.releases?.find((r) => r.name === WC_PACKAGE)?.newVersion ?? null
    );
  } catch (err) {
    die(`could not read ${name}: ${err.message}`);
  } finally {
    fs.rmSync(full, { force: true });
  }
}

const incoming = incomingVersion();
if (!incoming) {
  say(`nothing pending bumps ${WC_PACKAGE} — nothing to archive`);
  process.exit(0);
}

const currentLabel = readCurrentLabel(fs.readFileSync(configPath, "utf8"));
if (currentLabel === null)
  die("could not find versions.current.label in docusaurus.config.ts");

const incomingLabel = majorMinor(incoming);
if (incomingLabel === currentLabel) {
  say(`${incoming} stays inside ${currentLabel} — nothing to archive`);
  process.exit(0);
}

say(
  `${incoming} crosses ${currentLabel} -> ${incomingLabel}; archiving the outgoing line`,
);

// One implementation of the archive, not two. Everything that makes the snapshot
// correct — the ordering precondition, the allowlist prune, freezing version.js —
// lives in that script and is tested there.
const args = [path.join(scriptsDir, "wc-snapshot-version.mjs")];
if (dryRun) args.push("--dry-run");
try {
  execFileSync(process.execPath, args, {
    cwd: repoRoot,
    stdio: "inherit",
    env: { ...process.env, WC_VERSION: incoming },
  });
} catch {
  die(
    "the snapshot failed, so the version bump has not run. Fix the cause and retry.",
  );
}
