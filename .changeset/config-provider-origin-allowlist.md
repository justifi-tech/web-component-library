---
"@justifi/webcomponents": minor
---

`justifi-config-provider` now accepts `iframe-origin` and `api-origin` only as a canonical origin (`scheme://host[:port]`, no path, no trailing slash) on a JustiFi host: `components.`, `wc-proxy.` or `api.` on `justifi.ai` or `justifi-staging.com` over https, or a loopback host (`localhost`, `127.0.0.1`, `[::1]`, http or https, any port). Any other value is ignored with a `console.error` naming the value and the fallback, and the build default is used.

Why: a script running on the host page could redirect every hosted field, and every API call carrying the auth token, to a host it controls just by injecting the provider element. This closes that declarative lever; it does not (and cannot) stop same-page JavaScript that patches the SDK directly — the iframe origin boundary is what protects card data from the page. Hosts are listed explicitly rather than as `*.justifi.ai` so a forgotten subdomain can never serve fake card fields.

Staging hosts are accepted by every build, including the published production one. There is one published bundle, built from the production `IFRAME_ORIGIN` / `PROXY_API_ORIGIN`, and the staging deployments of the consuming apps install that same artifact and switch tier at runtime through these two props. Refusing staging there would point staging pages at production hosted fields and the production API.

Visible change: tunnel or LAN URLs (`https://*.ngrok.io`, `http://192.168.x.x`, `host.docker.internal`), merchant-run reverse proxies, and non-canonical forms such as a trailing slash are no longer accepted through the attribute. For tunnel or LAN testing set `IFRAME_ORIGIN` / `PROXY_API_ORIGIN` in `.env` at build time instead. Local-dev and staging overrides keep working unchanged.
