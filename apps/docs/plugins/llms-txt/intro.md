# JustiFi Web Components

> `@justifi/webcomponents` is JustiFi's library of embeddable UI components for payments and merchant onboarding. The components are framework-agnostic custom elements and work in React, Vue, Angular or plain HTML. JustiFi itself is payments infrastructure for software platforms; this index covers the component library only.

Key facts for working with the library:

- Load the components from the CDN with a `<script type="module" src="https://cdn.jsdelivr.net/npm/@justifi/webcomponents@<version>/dist/webcomponents/webcomponents.esm.js">` tag, or install the `@justifi/webcomponents` package from npm. Either way they register as custom elements and are used as ordinary HTML tags: `<justifi-checkout auth-token="token" checkout-id="chk_123"></justifi-checkout>`.
- Components run in the browser and authenticate with a **web component token**, created server-side via `POST https://api.justifi.ai/v1/web_component_tokens`, scoped to specific resources and valid for 60 minutes. Never send client secrets to a browser.
- Raw card and bank details should not reach your servers. Collect them with the tokenize payment method component and pass the resulting payment method token to Create Payment.
- The pages below document the current release. Earlier minor versions are archived under `/web-components/<version>/` and are not indexed here.
