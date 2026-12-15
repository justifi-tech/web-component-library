---
"@justifi/webcomponents": minor
---

Sezzle creates its order when the customer submits, not when the checkout is
created. `justifi-sezzle-payment-method` now calls
`POST /v1/checkouts/:id/sezzle/orders` on every submit and opens the popup on
the returned `provider_checkout_url`, so a retry after a cancel or an amount
change gets the current order. The Sezzle SDK is configured from the checkout's
new `bnpl_config` block, and `bnpl` is removed from `ICheckout` and `Checkout`. A failed
order create resolves with the `sezzle_order_create_failed` error code.
