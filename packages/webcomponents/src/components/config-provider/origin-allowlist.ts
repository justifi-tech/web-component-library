/**
 * Which `iframe-origin` / `api-origin` values <justifi-config-provider> accepts.
 *
 * The two props exist so staging and local development can point the SDK at
 * non-production JustiFi hosts. Anything else is refused and the build default
 * is kept: a script that can inject `<justifi-config-provider>` into a merchant
 * page must not be able to redirect the hosted fields, or the API calls that
 * carry the auth token, to a host it controls.
 *
 * Hosts are listed explicitly rather than as `*.justifi.ai`, so a forgotten
 * subdomain (a dangling CNAME on a marketing or docs host) can never become a
 * place to serve fake card fields from.
 *
 * Staging hosts are accepted by every build, deliberately. There is exactly one
 * published bundle — `publish.yml` builds once from one pair of `IFRAME_ORIGIN`
 * / `PROXY_API_ORIGIN` secrets, which are the production origins — and the
 * staging deployments of the consuming apps install that same npm artifact and
 * switch tier at runtime through these props. Gating staging on the build's own
 * default would therefore refuse it everywhere it is actually used, silently
 * pointing staging pages at production hosted fields and the production API.
 */
const ALLOWED_HOSTS = [
  'components.justifi.ai',
  'wc-proxy.justifi.ai',
  'api.justifi.ai',
  'components.justifi-staging.com',
  'wc-proxy.justifi-staging.com',
  'api.justifi-staging.com',
];
const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

const ALLOWED_LIST_TEXT =
  'https://{components,wc-proxy,api}.justifi.ai, the same hosts on ' +
  'justifi-staging.com, or a localhost origin';

const parseOrigin = (value: unknown): URL | null => {
  if (typeof value !== 'string' || value === '') return null;
  try {
    return new URL(value);
  } catch {
    return null;
  }
};

/**
 * True when `value` is a canonical origin (`scheme://host[:port]`, nothing
 * else) on a JustiFi host over https, or on a loopback host over http/https
 * (any port).
 *
 * Requiring `url.origin === value` is what rejects userinfo, paths, query,
 * fragments, casing and default-port variants in one check. Consumers append
 * `/v1/…` and `/v2/…` to the value and Google Pay compares `event.origin`
 * against it by string, so a non-canonical value would break downstream.
 */
export const isAllowedOrigin = (value: unknown): value is string => {
  const url = parseOrigin(value);
  if (!url || url.origin !== value) return false;

  if (LOOPBACK_HOSTS.includes(url.hostname)) {
    return url.protocol === 'http:' || url.protocol === 'https:';
  }

  return url.protocol === 'https:' && ALLOWED_HOSTS.includes(url.hostname);
};

const describe = (value: unknown) =>
  typeof value === 'string' ? value : `<${typeof value}>`;

/**
 * Returns `value` unchanged when it is an allowed origin, otherwise `fallback`.
 * A refused value logs one console.error so both an injection attempt and a
 * plain typo are visible instead of silently rendering an empty field.
 */
export const resolveOrigin = (
  prop: 'iframe-origin' | 'api-origin',
  value: unknown,
  fallback: string,
): string => {
  if (value === undefined || value === null || value === fallback) return fallback;
  if (isAllowedOrigin(value)) return value;

  console.error(
    `@justifi/webcomponents: <justifi-config-provider ${prop}="${describe(value)}"> ` +
    `is not an allowed JustiFi origin and was ignored. Using "${fallback}". ` +
    `Allowed: ${ALLOWED_LIST_TEXT}.`,
  );
  return fallback;
};
