# `@repo/docs` — the Web Components documentation site

Docusaurus app that will serve `https://docs.justifi.tech/web-components/*`. It is a
**scaffold**: nothing consumes it yet and nothing deploys it.

```bash
pnpm --filter @repo/docs start    # dev server
pnpm --filter @repo/docs build    # production build -> apps/docs/build
pnpm --filter @repo/docs serve    # serve the build
```

## What is fixed, and why

Three config values are a contract, not preferences. Each one, changed, changes a live
URL. They come from `docs/adr/0001-web-components-docs-url-contract-and-front-door.md`,
and changing one means amending that ADR first:

| Value | Setting |
|---|---|
| Public path | `baseUrl: '/web-components/'` with `routeBasePath: '/'` |
| Trailing slash | `trailingSlash: false` |
| Host | `url: 'https://docs.justifi.tech'` |

`onBrokenLinks` is `'throw'` for the same reason: a broken internal link here is a broken
published URL, so it should fail the build rather than warn.

Docusaurus is pinned to **3.9.2** and React to **18.3.1** to match `public-docs`, so
porting the content is a port rather than a migration.

## The webpack pin

The repo root pins `webpack` to `5.98.0` through `pnpm.overrides`. That pin exists for
this app, and removing it breaks every build here.

Docusaurus 3.9.2 pulls `webpackbar@6.0.1`, which extends webpack's `ProgressPlugin`,
calls `super({ activeModules: true })` — valid — and then overwrites `this.options` with
its own bag: `name`, `color`, `reporters`, `reporter`. webpack later moved
`ProgressPlugin` option validation out of the constructor, where it only ever saw the
valid `super()` argument, and into compiler-validate time, where it inspects
`this.options` and rejects those four keys. On webpack 5.113.0 the build dies with:

```
Invalid options object. Progress Plugin has been initialized using an options object
that does not match the API schema.
  * options has an unknown property 'name'
```

`public-docs` never hit this because its lockfile froze webpack at 5.98.0. Nothing else
in this monorepo depends on webpack — every dependent in the lockfile is Docusaurus or a
loader Docusaurus pulls — so the override is scoped to this app in practice.

Remove the pin when Docusaurus ships a `webpackbar` that stops overwriting `this.options`.

## What is still a placeholder

- `docs/index.md` — one page, so the site builds. Task 3.2 points this app at the `docs`
  workspace package instead of this folder.
- `sidebars.ts` — task 3.3 ports the real sidebar.
- No stylesheets yet — task 3.4 brings `tokens.css`, `chrome.css` and `content.css` across.
- No `/web-components/` index — task 3.11.
