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
          path: 'docs',
          routeBasePath: '/',
          sidebarPath: './sidebars.ts',
        },
        blog: false,
        pages: false,
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    navbar: {
      title: 'JustiFi Web Components',
    },
    colorMode: {
      respectPrefersColorScheme: true,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
