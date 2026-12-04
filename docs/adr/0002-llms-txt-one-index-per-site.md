# ADR 0002 — `llms.txt`: one index per site, cross-linked

- **Status:** Accepted
- **Date:** 2026-12-04
- **Milestone:** [Decouple WC Docs from public-docs](https://github.com/justifi-tech/engineering-artifacts/milestone/200)
- **Covers:** engineering-artifacts [#4436](https://github.com/justifi-tech/engineering-artifacts/issues/4436)
- **Builds on:** [ADR 0001](./0001-web-components-docs-url-contract-and-front-door.md), whose §1 contract
  already covers the `.md` twin beside every page

---

## 1. Decision

**Each site emits its own pair, and each pair names the other.**

| Site | Emits | Covers |
|---|---|---|
| `public-docs` | `https://docs.justifi.tech/llms.txt`, `…/llms-full.txt` | the main docs and the API spec |
| this repo (`apps/docs`) | `https://docs.justifi.tech/web-components/llms.txt`, `…/web-components/llms-full.txt` | the web components sidebar and its 45 `.md` twins |

The count is **45**, not the 46 the milestone description states: that figure counts `/api-spec/justifi-web-components.md`, an API-spec page titled "JustiFi Web Components" that belongs to `public-docs` and stays there. Verified 2026-12-04 against the live `llms.txt`.

Each file carries an absolute link to the other site's pair, as a named section, so a consumer that
lands on either one can reach everything.

**The trade, stated plainly: one extra fetch for a consumer, in exchange for each repo owning and
shipping its own index.** That is the whole point of the milestone, and it is accepted knowingly —
see the accepted risk in §4.

---

## 2. Why not keep `public-docs` stitching

The alternative on #4436 was for `public-docs` to keep producing one index across the proxy. Its
plugin cannot do that without a new capability.

`plugins/llms-txt/index.mjs` builds the `.md` twins in `postBuild`, by reading each page's built
HTML off its own disk — `fs.readFile(path.join(outDir, page.page + '.html'))` — and converting it to
Markdown. Once the web components pages are no longer part of that build, `outDir` does not contain
them. "Stitching across the proxy" therefore means **a build-time HTTP fetch of another
deployment's rendered HTML, inside CI**: a cross-repo network dependency on every `public-docs`
build, and a build that breaks when the other site is mid-deploy.

---

## 3. The consequence, written down

**The `.md` twins stay inside the §1 URL contract.** ADR 0001 §1 names them explicitly. All 45 must
still answer `200 0` at `/web-components/<page>.md` after the flip. They are produced by whatever
this repo emits — so the plugin is **mandatory work**, not a nicety, exactly as the `.html` rewrite
in ADR 0001 §3 was. It gates
[#4435](https://github.com/justifi-tech/engineering-artifacts/issues/4435), which verifies every URL
at the origin before any traffic.

**Full page text moves too, not just the index.** Today the root `llms-full.txt` inlines the
complete text of all 45 web components pages (1.3 MB; `Source: …/web-components/introduction` at
line 4887 of the live file). After the split it does not. The sentence the plugin generates —
*"Every page below is Markdown. The full text of all of them is in one file"* — survives that
literally, because "all of them" is scoped to the pages it just listed. It is still worth
rewording, since a reader may reasonably take the site index for a complete one; that is polish,
not a correctness fix.

**`public-docs` stays a small deletion.** Removing the producer is still one line:
`docusaurus.config.ts:201`, the `{ pluginId: 'web-components', sidebarId: 'wc', sectionPrefix: … }`
entry. The additions are the other half of §1's mutual link — `public-docs` must name our pair
the way we name its — and `src/pages/ai.md`, the **public** page at `/ai` that tells readers the
index covers "every guide, web component and API reference page". That sentence becomes false, and
the page offers no route to the web components pair. Both belong in
[#4439](https://github.com/justifi-tech/engineering-artifacts/issues/4439); neither is in its body
as written.

---

## 4. Rejected and considered

**Rejected — mirroring the 45 entries into the root file.** A copied list is the only version of
this that can actually go stale. A link cannot.

**Considered and dropped — keeping four or five hand-written web components entry points inline in
the root file**, as a hedge against consumers that read `llms.txt` flat and do not follow links to
another index. Dropped because it re-introduces a hand-maintained list of our pages in the other
repo, which is the coupling this milestone exists to remove.

> **Accepted risk.** `llms.txt` has no defined recursion, and we have not measured how real
> consumers behave. A client that reads only the root index and follows nothing will not see the
> web components pages. We are accepting that in exchange for the separation. If it proves to cost
> us, the hedge above is the cheap reversal — five lines in `intro.md`, no architecture change.

---

## 5. What this binds downstream

- **A new task in this repo: port the `llms-txt` plugin into `apps/docs`.** Nothing in the milestone
  covers it today — the repo contains no `llms` reference outside these ADRs. It carries the
  HTML-to-Markdown conversion, the admonition handling, the Prism language fix and the
  absolute-link rewrite. It must land before
  [#4435](https://github.com/justifi-tech/engineering-artifacts/issues/4435).
- **[#4439](https://github.com/justifi-tech/engineering-artifacts/issues/4439) (6.1)** gains the
  cross-link, the reworded `llms-full.txt` sentence and the `src/pages/ai.md` edit, alongside the
  one-line plugin-config deletion.
- **Both cross-links are absolute `https://docs.justifi.tech/…` URLs.** The two files are emitted by
  different builds under different `baseUrl`s; a root-relative link would resolve differently
  depending on which one you read.

---

*Every factual claim above was read on 2026-12-04 from `public-docs/plugins/llms-txt/index.mjs`,
`public-docs/docusaurus.config.ts`, the live `llms.txt` and `llms-full.txt`, and this repo's tree —
not recalled.*
