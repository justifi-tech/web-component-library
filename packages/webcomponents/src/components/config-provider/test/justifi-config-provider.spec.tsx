import { newSpecPage } from '@stencil/core/testing';
import { JustifiConfigProvider } from '../justifi-config-provider';
import * as configStateModule from '../config-state';

const { configState } = configStateModule;

// setupTests.js bakes production defaults, so these specs run as a production
// build — which is what every published bundle is.
const STAGING_IFRAME = 'https://components.justifi-staging.com';
const STAGING_API = 'https://wc-proxy.justifi-staging.com';
const LOCAL_IFRAME = 'http://localhost:3003';
const EVIL = 'https://evil.example';

describe('justifi-config-provider', () => {
  let consoleSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  const render = (html: string) =>
    newSpecPage({ components: [JustifiConfigProvider], html });

  describe('defaults', () => {
    it('applies the build defaults when no attribute is set', async () => {
      await render('<justifi-config-provider></justifi-config-provider>');

      expect(configState.iframeOrigin).toBe(IFRAME_ORIGIN);
      expect(configState.apiOrigin).toBe(PROXY_API_ORIGIN);
      expect(consoleSpy).not.toHaveBeenCalled();
    });
  });

  describe('legitimate overrides', () => {
    it('accepts a local dev iframe origin', async () => {
      await render(`<justifi-config-provider iframe-origin="${LOCAL_IFRAME}"></justifi-config-provider>`);

      expect(configState.iframeOrigin).toBe(LOCAL_IFRAME);
      expect(consoleSpy).not.toHaveBeenCalled();
    });

    // The published bundle is built with production defaults, and the staging
    // deployments of customer-admin-fe and justifi-portal install that same
    // artifact and switch tier through these attributes. Refusing this pair
    // would point staging pages at production hosted fields and the production
    // API, silently.
    it('accepts staging origins even though the build default is production', async () => {
      await render(
        `<justifi-config-provider iframe-origin="${STAGING_IFRAME}" api-origin="${STAGING_API}"></justifi-config-provider>`,
      );

      expect(configState.iframeOrigin).toBe(STAGING_IFRAME);
      expect(configState.apiOrigin).toBe(STAGING_API);
      expect(consoleSpy).not.toHaveBeenCalled();
    });
  });

  describe('refused overrides', () => {
    it('keeps the build default iframe origin when iframe-origin is not a JustiFi origin', async () => {
      await render(`<justifi-config-provider iframe-origin="${EVIL}"></justifi-config-provider>`);

      expect(configState.iframeOrigin).toBe(IFRAME_ORIGIN);
    });

    it('keeps the build default api origin when api-origin is not a JustiFi origin', async () => {
      await render(`<justifi-config-provider api-origin="${EVIL}"></justifi-config-provider>`);

      expect(configState.apiOrigin).toBe(PROXY_API_ORIGIN);
    });

    it('logs exactly one console.error naming the prop, the refused value and the fallback', async () => {
      await render(`<justifi-config-provider iframe-origin="${EVIL}"></justifi-config-provider>`);

      expect(consoleSpy).toHaveBeenCalledTimes(1);
      const message = String(consoleSpy.mock.calls[0][0]);
      expect(message).toContain('iframe-origin');
      expect(message).toContain(EVIL);
      expect(message).toContain(IFRAME_ORIGIN);
    });

    it('ignores attribute changes after load (no watcher re-applies config)', async () => {
      const page = await render(`<justifi-config-provider iframe-origin="${LOCAL_IFRAME}"></justifi-config-provider>`);
      expect(configState.iframeOrigin).toBe(LOCAL_IFRAME);

      page.root.setAttribute('iframe-origin', EVIL);
      await page.waitForChanges();

      expect(configState.iframeOrigin).toBe(LOCAL_IFRAME);
      expect(consoleSpy).not.toHaveBeenCalled();
    });

    it('still completes the config handshake and passes account-id through', async () => {
      const setConfigStateSpy = jest.spyOn(configStateModule, 'setConfigState');

      await render(
        `<justifi-config-provider iframe-origin="${EVIL}" account-id="acc_123"></justifi-config-provider>`,
      );

      expect(setConfigStateSpy).toHaveBeenCalledTimes(1);
      expect(setConfigStateSpy).toHaveBeenCalledWith({
        apiOrigin: PROXY_API_ORIGIN,
        iframeOrigin: IFRAME_ORIGIN,
        accountId: 'acc_123',
      });
      expect(configState.accountId).toBe('acc_123');
      setConfigStateSpy.mockRestore();
    });
  });
});
