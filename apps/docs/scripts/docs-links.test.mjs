// A root-relative link in the docs source survives the build and still lands on
// the wrong page. `onBrokenLinks: 'throw'` cannot catch it, so this test does.
//
// `/web-components/merchant-tools/payouts-list` builds green here only because
// `addBaseUrl` refuses to prefix a URL that already starts with baseUrl — the
// guard that exists to stop `/baseUrl/baseUrl/…`. The link is right by accident:
// the string public-docs needed (baseUrl `/` plus routeBasePath
// `/web-components/`) happens to equal the string this site needs (baseUrl
// `/web-components/`).
//
// It is also not version-aware. The numbered list on
// /web-components/6.13/merchant-tools sends the reader to the CURRENT docs while
// the sidebar beside it stays on 6.13 — live on production today and frozen into
// both snapshots. Every snapshot cut from a page carrying one inherits the jump.
//
// Write `./payouts-list.mdx` instead. Docusaurus rewrites a link that names a
// real markdown file to that file's route inside the reader's own version. A
// bare `./payouts-list` is NOT that: with no extension it stays a URL and
// resolves against the page's URL, so from an index page at
// /web-components/merchant-tools it points at /web-components/payouts-list. That
// one the build does catch.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { docsDir } from "./paths.mjs";

const MARKDOWN = /\.mdx?$/;
const SKIP = new Set(["node_modules", "dist", ".turbo", "adr", "templates"]);

/** Every markdown file the site publishes. */
function markdownFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory())
      return SKIP.has(entry.name) ? [] : markdownFiles(full);
    return MARKDOWN.test(entry.name) ? [full] : [];
  });
}

/** `](…)` targets, which is the only link form these pages use. */
function linkTargets(source) {
  return [...source.matchAll(/\]\(([^)\s]+)/g)].map((m) => m[1]);
}

test("no documentation page links by root-relative path", () => {
  const offenders = markdownFiles(docsDir).flatMap((file) =>
    linkTargets(fs.readFileSync(file, "utf8"))
      .filter((target) => target.startsWith("/"))
      .map((target) => `${path.relative(docsDir, file)} -> ${target}`),
  );
  assert.deepEqual(
    offenders,
    [],
    "name the target file instead (./page.mdx, ../section/page.mdx) so the link " +
      "resolves inside the reader's version:\n  " +
      offenders.join("\n  "),
  );
});

test("the scan actually reaches the pages it is guarding", () => {
  const files = markdownFiles(docsDir);
  assert.ok(
    files.length > 40,
    `expected the whole docs tree, found ${files.length} files`,
  );
  assert.ok(
    files.some((f) =>
      f.endsWith(path.join("merchant-tools", "merchant-tools.mdx")),
    ),
    "merchant-tools.mdx is one of the pages this test exists for",
  );
});

test("a root-relative link is what the scan reports", () => {
  assert.deepEqual(
    linkTargets(
      "see [x](/web-components/frameworks/vue) and [y](./vue.mdx) and [z](#anchor)",
    ),
    ["/web-components/frameworks/vue", "./vue.mdx", "#anchor"],
  );
});
