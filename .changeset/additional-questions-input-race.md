---
"@justifi/webcomponents": patch
---

Fix input being silently discarded on the Additional Questions step of
`justifi-payment-provisioning`. The step fetched the business from
`componentDidLoad` instead of `componentWillLoad`, so its first paint was a
fully interactive, empty form; the fetch then swapped that form for the loading
skeleton and remounted it, throwing away anything typed in between. Every other
step already fetched in `componentWillLoad`, which is why this was the only
step affected. The form now paints the skeleton first, as the other seven do.
