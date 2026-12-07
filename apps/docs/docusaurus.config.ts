import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import { themes as prismThemes } from 'prism-react-renderer';

// The main docs site. Every navbar destination outside /web-components/* lives there and
// keeps living there after this app takes over its own prefix, so those links have to be
// absolute — a root-relative `/api-spec` would get this app's baseUrl prepended and point
// at /web-components/api-spec. Same reasoning as public-docs#4410, pointing the other way.
const MAIN_DOCS = 'https://docs.justifi.tech';

// nightOwl with its background swapped to match --jf-surface-raised. Carried over from
// public-docs with the three stylesheets, because it is the same token work: prism is
// consumed by JS, not CSS, so this has to stay a literal hex rather than a var().
const darkCodeTheme = {
  ...prismThemes.nightOwl,
  plain: {
    ...prismThemes.nightOwl.plain,
    backgroundColor: '#2D3E4E',
  },
};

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
  // Matches public-docs, because it is the second half of every page title:
  // "Introduction | JustiFi Documentation". The reader is on one site as far as the
  // browser tab is concerned, and this app serving a prefix of it does not change that.
  title: 'JustiFi Documentation',
  tagline: 'JustiFi - Fintech Infrastructure for Platforms',
  favicon: 'img/favicon.png',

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
          // Versioning, carried from public-docs. `versioned_docs/`, `versioned_sidebars/`
          // and `versions.json` sit beside this file because Docusaurus resolves them from
          // siteDir and offers no option to move them; `path` above governs the current
          // version only.
          //
          // `current.label` is written by `pnpm version-packages`, which archives the
          // outgoing line first. A test asserts it matches packages/webcomponents, because
          // nothing else can: the site builds green whatever this says.
          //
          // It went 6.16 -> 6.17 by hand, once, in the PR that wired that up. 6.15 and 6.16
          // have no snapshot and will not get one: neither was ever cut, here or in
          // public-docs, so no published URL is missing, and building one now would archive
          // today's docs under an old label — the exact failure wc-snapshot-version.mjs
          // refuses to perform.
          includeCurrentVersion: true,
          lastVersion: 'current',
          versions: { current: { label: '6.17', banner: 'none' } },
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
        theme: {
          // Copied verbatim from public-docs, and the load order is load-bearing:
          // later files win ties against earlier ones. `redoc.css` is deliberately not
          // here — every selector in it is scoped to `html.plugin-redoc`, and this site
          // has no `/api-spec`. Copies, not a shared package: extract one when they have
          // actually drifted, not before.
          customCss: [
            './src/css/tokens.css',
            './src/css/chrome.css',
            './src/css/content.css',
          ],
        },
      } satisfies Preset.Options,
    ],
  ],

  plugins: [
    [
      './plugins/llms-txt/index.mjs',
      {
        // The default docs plugin is the only one here, and `wc` is the sidebar it
        // renders — the same id public-docs used, so the entries come out in the same
        // order. No `sectionPrefix`: every page in this file is a web components page.
        docs: [{ pluginId: 'default', sidebarId: 'wc' }],
        // The rest of JustiFi's documentation keeps its own pair of files, published by
        // public-docs. Each index links the other; absolute, because the two are emitted
        // by different builds under different baseUrls. ADR 0002.
        related: {
          title: 'The rest of the JustiFi documentation',
          pages: [
            {
              title: 'JustiFi docs index',
              url: `${MAIN_DOCS}/llms.txt`,
              note: 'the API, getting started and everything outside /web-components/',
            },
            {
              title: 'JustiFi docs, full text',
              url: `${MAIN_DOCS}/llms-full.txt`,
              note: 'the same pages, one file',
            },
          ],
        },
      },
    ],
  ],

  themeConfig: {
    // The social card. public-docs serves the same image for /web-components/* today.
    image: 'img/justifi-logo-navy.png',
    navbar: {
      // No `title`: public-docs has it commented out and shows the logo alone.
      logo: {
        alt: 'JustiFi',
        src: 'img/justifi-logo-navy.svg',
        srcDark: 'img/justifi-logo-white.svg',
        // The brand goes to the docs home, as it does in production today. Without this
        // Docusaurus points it at `baseUrl`, i.e. /web-components/, which would make the
        // logo mean something different here than on every other page of the same site.
        href: `${MAIN_DOCS}/`,
        target: '_self',
      },
      items: [
        // `to` rather than `href` for the three main-docs links, on purpose. Both render a
        // plain <a> for an absolute URL, but `href` also makes the theme append the
        // "opens in new tab" icon — and production has that icon on exactly two items,
        // Changelog and GitHub. `target: '_self'` undoes the _blank that Docusaurus adds
        // to any absolute URL; these are the same site to a reader, so they stay in-tab.
        {
          to: `${MAIN_DOCS}/gettingStarted`,
          target: '_self',
          label: 'Documentation',
          position: 'left',
        },
        {
          to: `${MAIN_DOCS}/api-spec`,
          target: '_self',
          label: 'API Specification',
          position: 'left',
        },
        // The one item that is ours. Active across every page in the sidebar, which is
        // what production does from the other side of the migration.
        {
          type: 'doc',
          docId: 'introduction',
          label: 'Web Components',
          position: 'left',
        },
        {
          to: `${MAIN_DOCS}/ai`,
          target: '_self',
          label: 'AI',
          position: 'left',
        },
        {
          href: 'https://github.com/justifi-tech/web-component-library/blob/main/packages/webcomponents/CHANGELOG.md',
          label: 'Changelog',
          position: 'right',
        },
        {
          type: 'docsVersionDropdown',
          position: 'right',
          dropdownActiveClassDisabled: true,
        },
        {
          href: 'https://github.com/justifi-tech',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      // public-docs has every link column commented out; the copyright is the footer.
      copyright: `Copyright © ${new Date().getFullYear()} JustiFi Technologies, Inc.`,
    },
    // Matches public-docs exactly. The scaffold had `respectPrefersColorScheme: true`
    // and no default, which rendered the site light on a light OS while production
    // renders dark for everyone — the screenshot comparison caught it. These three
    // stylesheets carry their own dark-mode blocks, so the mode is part of the port.
    colorMode: {
      defaultMode: 'dark',
      respectPrefersColorScheme: false,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: darkCodeTheme,
      additionalLanguages: ['bash', 'ruby', 'jsx'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
