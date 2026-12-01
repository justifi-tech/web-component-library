import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

// The Web Components documentation site. It is served at
// https://docs.justifi.tech/web-components/* and every one of those URLs must keep
// working byte for byte through the migration — see docs/adr/0001-*.md.
//
// Three values below are the contract, not preferences. Changing any of them changes
// live URLs, so they come from the ADR and amending them means amending the ADR first:
//   url + baseUrl  -> the public path stays /web-components/*
//   trailingSlash  -> false
//   routeBasePath  -> '/', so a page's URL is baseUrl + its slug, nothing in between
const config: Config = {
  title: 'JustiFi Web Components',
  tagline: 'Embeddable payment UI components',

  url: 'https://docs.justifi.tech',
  baseUrl: '/web-components/',
  trailingSlash: false,

  organizationName: 'justifi-tech',
  projectName: 'web-component-library',

  // A broken internal link is a broken published URL. Fail the build, don't warn.
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'warn',

  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      {
        docs: {
          // The content is the `docs` workspace itself — no npm publish, no
          // repository_dispatch, no sync script, no symlinked node_modules. The mdx files
          // import their helpers and the generated docs.json / component-tree.json by
          // relative path, so they resolve as soon as that folder is the docs root.
          path: '../../docs',
          routeBasePath: '/',
          sidebarPath: './sidebars.ts',
          // Everything in that folder that is not a documentation page.
          // `adr/` is ours: architecture decision records live there and must never
          // become public pages under /web-components/adr/… — see ADR 0001 §5.
          exclude: [
            '**/adr/**',
            '**/templates/**',
            '**/scripts/**',
            '**/*.ts',
            '**/*.tsx',
            '**/node_modules/**',
            '**/CHANGELOG.md',
          ],
        },
        blog: false,
        pages: false,
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    // No navbar brand yet, on purpose. Docusaurus links the brand at `baseUrl`, and
    // `/web-components/` has no page until task 3.11 builds the index — with
    // `onBrokenLinks: 'throw'` that brand link fails the build on all 46 pages. Chrome
    // parity is task 3.5; the index is 3.11. Whichever lands first owns this.
    navbar: {
      items: [],
    },
    colorMode: {
      respectPrefersColorScheme: true,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
