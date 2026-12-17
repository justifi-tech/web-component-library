# @justifi/webcomponents-docs

## 6.0.0

### Patch Changes

- Updated dependencies [c651a93]
  - @justifi/webcomponents@6.18.0

## 5.0.0

### Minor Changes

- 17ed450: Emit `justifi-payment-method-selected` from every payment method option.

  Only two components reported a selection: `justifi-sezzle-payment-method` and
  the (unrendered) `justifi-saved-payment-method`. Picking a new card, a new bank
  account, a saved method inside modular checkout, Apple Pay, Google Pay, PayPal
  or Venmo reported nothing, and `justifi-plaid-payment-method` declared the
  event but never emitted it — so a merchant tracking which method a shopper
  chose simply went quiet for most of the checkout.

  All eight options now emit it when clicked, with one payload shape everywhere:
  `{ type, id? }`, matching `checkoutStore.selectedPaymentMethod`. `type` is the
  `PAYMENT_METHODS` value; `id` carries the token when a saved method was picked.

  Nothing changes for anyone listening on the deprecated
  `paymentMethodOptionSelected`. The two components that fired it still fire it,
  with the payload they always had — Sezzle's bare `'sezzle'` string, and
  `justifi-saved-payment-method`'s whole option object. The six that never fired
  it don't start: for those, `justifi-payment-method-selected` is the only name,
  with no deprecated twin to retire later. `justifi-plaid-payment-method` had
  declared the deprecated emitter without ever firing it; that declaration is
  gone.

  For the wallets the event fires when the shopper starts the payment (the sheet
  opening or the button click), not when it completes, so it reports the choice
  rather than the outcome. PayPal reports `paypal` or `venmo` from the funding
  source.

- 544574e: Give every merchant-facing event a `justifi-` prefixed name, and emit both.

  Public event names were unprefixed and inconsistent — `error-event`,
  `checkout-changed`, `loaded`, `applePayStarted`. A bare name like `loaded` on
  the host page is easy to collide with, and nothing marked these as ours.

  Each one now has a second name: `justifi-` prefix, kebab-case, no `-event`
  suffix. `error-event` becomes `justifi-error`, `complete-form-step-event`
  becomes `justifi-form-step-complete`, `applePayStarted` becomes
  `justifi-apple-pay-started`, and so on.

  **Nothing breaks.** Every event fires under both names, from the same code path
  with the same payload, so an existing integration keeps working untouched. The
  old names are deprecated and will be removed in the next major — listen for the
  `justifi-` ones in new code. Docs now lead with the new names and carry a note
  on each page.

  `justifi-checkout` also emits `justifi-checkout-loaded` (and `loaded`) for the
  first time. The event has been declared and documented since before this
  change, but nothing ever emitted it, so the documented behaviour is now real:
  it fires once the checkout has loaded, carrying `{ checkout_status }`.

### Patch Changes

- Updated dependencies [0106b14]
- Updated dependencies [967e81a]
- Updated dependencies [a8df993]
- Updated dependencies [0ddf483]
- Updated dependencies [9bd9660]
- Updated dependencies [250b79c]
- Updated dependencies [17ed450]
- Updated dependencies [544574e]
  - @justifi/webcomponents@6.17.0

## 4.1.2

### Patch Changes

- 9bd9660: Point the Modular Checkout docs at the sub-component for field-level props. `mask-card-number` belongs on `<justifi-card-form>` and `show-account-number-confirmation` on `<justifi-bank-account-form>` — the wrapper is for checkout-level configuration. The introduction page now says so and no longer lists `mask-card-number` in its props table, and the Card Form page's example sets the attribute on the card form instead of the wrapper. Docs only; the wrapper prop still exists and still works.

## 4.1.1

### Patch Changes

- 02bb5d7: Fix the props table breaking apart partway down the page.

  A multi-line JSDoc comment on a `@Prop()` reaches the docs helpers verbatim
  through `docs.json`, newlines and all. A newline ends a GFM table row, so the
  table stopped at the first prop with a multi-line description and every prop
  below it spilled onto the page as raw pipe-delimited text. On Tokenize Payment
  Method and Unified Fintech Checkout™ that prop is `mask-card-number`, which put
  `show-account-number-confirmation` and the props after it outside the table.

  `escapeGfmTableCell` now collapses whitespace runs to a single space, so both
  the props and the parts tables survive any comment shape.

  `scripts/preview-tables.mjs` renders every component's tables and checks each
  kept all its rows; it is the package's `test` script, so a broken table now
  fails CI. Run it with `--open` to look at the rendered page.

- 624dc38: Remove PayPal and Venmo from the Checkout Browser Support payment-method table. PayPal is not announced yet, and Venmo ships only as a PayPal funding source, so neither belongs in the published availability matrix. Both rows come back with the PayPal sub-component docs.

## 4.1.0

### Minor Changes

- c1c83c5: Add a Checkout Browser Support page: minimum and recommended browser versions for the checkout components, the features that set each floor, and payment method availability per browser family.

### Patch Changes

- 15a9120: Add `mask-card-number` to `justifi-card-form`, `justifi-tokenize-payment-method`, `justifi-modular-checkout` and `justifi-checkout`. When set, the card number collapses to its last four digits once the field loses focus, with an eye toggle to reveal it again. Defaults to `false`, so existing integrations are unchanged.

  The masking happens in the hosted field, which must be deployed before this ships. It is a shoulder-surfing deterrent, not a PCI control.

- Updated dependencies [71597c6]
- Updated dependencies [d050583]
- Updated dependencies [7618887]
- Updated dependencies [9817dd6]
- Updated dependencies [b4c2934]
- Updated dependencies [15a9120]
- Updated dependencies [3f4dcfd]
- Updated dependencies [7618887]
- Updated dependencies [7618887]
- Updated dependencies [fa72d90]
- Updated dependencies [8cf1502]
  - @justifi/webcomponents@6.16.0

## 4.0.0

### Patch Changes

- Updated dependencies [35ce8b7]
- Updated dependencies [d95f63c]
- Updated dependencies [05a2a0b]
- Updated dependencies [ebaeec3]
  - @justifi/webcomponents@6.15.0

## 3.0.5

### Patch Changes

- Add Authorization section to Entities and Merchant Tools web components

## 3.0.4

### Patch Changes

- Updated dependencies
  - @justifi/webcomponents@6.14.4

## 3.0.2

### Patch Changes

- 805be54: Payment provisioning form steps now name the specific missing prop(s) in the MISSING_PROPS error (e.g. Missing required props: auth-token, business-id) instead of the generic Missing required props.
- Updated dependencies [805be54]
  - @justifi/webcomponents@6.14.3

## 3.0.1

### Patch Changes

- 3947114: Republish docs to include payment provisioning validation rules (jaris integration).

## 3.0.0

### Patch Changes

- Updated dependencies [9f3796e]
  - @justifi/webcomponents@6.14.0

## 2.0.0

### Patch Changes

- 5a0455c: Display current web-components version on introduction and code examples.
- 7f49c06: Respect disabled ACH in checkout: bank account form, Plaid and saved payment methods, and payment method selection no longer treat bank/ACH as available when ACH is turned off.
- 25c67d4: Add googlePayStarted event to documentation
- 25c67d4: Removed dead API showSkeleton
- 6264741: Introduce `googlePayEnv` optional prop to allow test on Google Pay on Unified Fintech Checkout
- 6264741: Derive `justifi-google-pay` Google Pay environment from checkout API mode (test → TEST, live or unset → PRODUCTION); keep optional `environment` prop to override.
- Updated dependencies [1bc5900]
- Updated dependencies [7f49c06]
- Updated dependencies [25c67d4]
- Updated dependencies [6264741]
- Updated dependencies [6264741]
  - @justifi/webcomponents@6.13.0

## 1.1.6

### Patch Changes

- 15457d2: Fix props table to accept union types

## 1.1.5

### Patch Changes

- Rename Google Pay merchantName to merchantDisplayName prop and use PRODUCTION as default environment

## 1.1.4

### Patch Changes

- 4d25f63: Add CodeBlock component for syntax-highlighted code snippets; refactor all documentation pages to use CodeBlock instead of raw pre/code tags; add react-syntax-highlighter and prismjs dependencies
- Updated dependencies [b9b5e47]
  - @justifi/webcomponents@6.12.3

## 1.1.3

### Patch Changes

- 47a6204: Fix broken relative links in modular-checkout sub-components index page
- Updated dependencies [489a6dc]
  - @justifi/webcomponents@6.12.2

## 1.1.2

### Patch Changes

- d17d163: add modular checkout complete examples
- Updated dependencies [bd81b03]
  - @justifi/webcomponents@6.12.1

## 1.1.1

### Patch Changes

- 1ee8cef: Fix export and dist issues

## 2.0.0

### Patch Changes

- Updated dependencies [7a9db8b]
- Updated dependencies [fa5b6ec]
- Updated dependencies [f7db618]
  - @justifi/webcomponents@6.12.0

## 1.0.0

### Minor Changes

- a354d43: Create new @justifi/webcomponents-docs package for publishing documentation assets. This package exports MDX documentation files, component metadata (docs.json, component-tree.json), and helper utilities for consuming documentation in external projects.

### Patch Changes

- Updated dependencies [9829d87]
- Updated dependencies [e20f910]
- Updated dependencies [b2c1aa0]
  - @justifi/webcomponents@6.11.0

## 0.1.0

### Minor Changes

- 2322849: Create new @justifi/webcomponents-docs package for publishing documentation assets. This package exports MDX documentation files, component metadata (docs.json, component-tree.json), and helper utilities for consuming documentation in external projects.

### Patch Changes

- Updated dependencies [3406f47]
- Updated dependencies [b37b70b]
  - @justifi/webcomponents@6.10.1
