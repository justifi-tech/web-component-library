import { isAllowedOrigin, resolveOrigin } from '../origin-allowlist';

// Production build defaults; the allowlist does not vary by build tier, these
// are only here as the `fallback` a refused value falls back to.
const PROD_BUILD = 'https://components.justifi.ai';

describe('isAllowedOrigin', () => {
  describe('accepted', () => {
    it.each([
      ['https://components.justifi.ai', 'production iframe host'],
      ['https://wc-proxy.justifi.ai', 'production api proxy'],
      ['https://api.justifi.ai', 'production api'],
      ['https://components.justifi-staging.com', 'staging iframe host'],
      ['https://wc-proxy.justifi-staging.com', 'staging api proxy'],
      ['https://api.justifi-staging.com', 'staging api'],
      ['http://localhost:3003', 'localhost over http, any port'],
      ['https://localhost:3003', 'localhost over https'],
      ['http://127.0.0.1:3003', 'IPv4 loopback'],
      ['http://[::1]:3003', 'IPv6 loopback'],
    ])('accepts %s (%s)', (origin) => {
      expect(isAllowedOrigin(origin)).toBe(true);
    });
  });

  describe('rejected', () => {
    it.each([
      ['https://evil.example', 'foreign host'],
      ['https://justifi.ai', 'the apex itself is not a service host'],
      ['https://test-iframe.justifi.ai', 'unknown justifi.ai subdomain'],
      ['https://a.b.justifi-staging.com', 'unknown nested staging subdomain'],
      ['https://justifi.ai.evil.example', 'allowed apex as a subdomain of a foreign host'],
      ['https://notjustifi.ai', 'suffix without the dot boundary'],
      ['https://components.justifi.ai.attacker.com', 'allowed host as a prefix'],
      ['https://justifi-ai.com', 'look-alike apex'],
      ['http://components.justifi.ai', 'plain http on a non-loopback host'],
      ['http://components.justifi-staging.com', 'plain http on a staging host'],
      ['https://components.justifi.ai@evil.example', 'allowed host in userinfo'],
      ['https://foo@components.justifi.ai', 'userinfo in front of an allowed host'],
      ['https://evil.example#components.justifi.ai', 'allowed host in fragment'],
      ['https://evil.example/?next=https://components.justifi.ai', 'allowed host in query'],
      ['https://components.justifi.ai.', 'trailing-dot FQDN form of an allowed host'],
      ['https://components.justifi.аi', 'IDN homoglyph (Cyrillic a) of an allowed host'],
      ['http://localhost.evil.example', 'localhost as a subdomain label'],
      ['javascript:alert(1)', 'javascript scheme'],
      ['data:text/html,x', 'data scheme'],
      ['//evil.example', 'scheme-relative'],
      ['components.justifi.ai', 'no scheme'],
      ['', 'empty string'],
    ])('rejects %s (%s)', (origin) => {
      expect(isAllowedOrigin(origin)).toBe(false);
    });

    it.each([
      ['https://components.justifi.ai/', 'trailing slash'],
      ['https://components.justifi.ai/v2?x=1', 'path and query'],
      ['https://Components.JustiFi.AI', 'non-canonical casing'],
      ['HTTPS://components.justifi.ai', 'non-canonical scheme casing'],
      ['https://components.justifi.ai:443', 'explicit default port'],
      ['https://components.justifi.ai ', 'trailing whitespace'],
      ['http://127.1', 'shorthand loopback that URL normalizes'],
    ])('rejects non-canonical %s (%s) even on an allowed host', (origin) => {
      expect(isAllowedOrigin(origin)).toBe(false);
    });

    it.each([
      [undefined, 'undefined'],
      [null, 'null'],
      [42, 'number'],
      [{ href: 'https://components.justifi.ai' }, 'object'],
      [Object.create(null), 'object without a prototype'],
    ])('rejects non-string %p (%s)', (value) => {
      expect(isAllowedOrigin(value)).toBe(false);
    });
  });
});

describe('resolveOrigin', () => {
  let consoleSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  it.each([
    'https://components.justifi-staging.com',
    'https://wc-proxy.justifi-staging.com',
    'http://localhost:3003',
    'http://[::1]:3003',
  ])('returns an accepted value byte-identical: %s', (origin) => {
    expect(resolveOrigin('iframe-origin', origin, PROD_BUILD)).toBe(origin);
    expect(consoleSpy).not.toHaveBeenCalled();
  });

  it('returns the fallback silently when no value was provided', () => {
    expect(resolveOrigin('iframe-origin', undefined, PROD_BUILD)).toBe(PROD_BUILD);
    expect(resolveOrigin('api-origin', null, PROD_BUILD)).toBe(PROD_BUILD);
    expect(consoleSpy).not.toHaveBeenCalled();
  });

  it('returns the fallback and logs once when the value is refused', () => {
    const result = resolveOrigin('api-origin', 'https://evil.example', PROD_BUILD);

    expect(result).toBe(PROD_BUILD);
    expect(consoleSpy).toHaveBeenCalledTimes(1);
    const message = String(consoleSpy.mock.calls[0][0]);
    expect(message).toContain('api-origin');
    expect(message).toContain('https://evil.example');
    expect(message).toContain(PROD_BUILD);
  });

  it('does not throw on a property value that cannot be stringified', () => {
    const exotic = Object.create(null);

    expect(() => resolveOrigin('iframe-origin', exotic, PROD_BUILD)).not.toThrow();
    expect(resolveOrigin('iframe-origin', exotic, PROD_BUILD)).toBe(PROD_BUILD);
    expect(String(consoleSpy.mock.calls[0][0])).toContain('<object>');
  });
});
