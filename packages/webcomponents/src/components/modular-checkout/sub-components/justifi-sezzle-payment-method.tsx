import { Component, h, Method, Event, EventEmitter, State } from '@stencil/core';
import { formatCurrency } from '../../../utils/utils';
import { PaymentMethodPayload } from '../../checkout/payment-method-payload';
import { checkoutStore } from '../../../store/checkout.store';
import { StyledHost } from '../../../ui-components';
import { PAYMENT_METHODS, SelectedPaymentMethod } from '../ModularCheckout';
import { emitPublic } from '../../../api/emit-public';
import { CheckoutService } from '../../../api/services/checkout.service';

const SEZZLE_ORDER_CREATE_FAILED = 'sezzle_order_create_failed';

const sezzleLogo = () => (
  <img
    class="sezzle-smart-button-logo-img"
    src="https://media.sezzle.com/branding/2.0/Sezzle_Logo_FullColor.svg"
    alt="Sezzle"
    style={{
      display: 'inline',
      width: '80px',
      marginLeft: '5px',
      marginTop: '-5px',
    }}
  />
);

@Component({
  tag: 'justifi-sezzle-payment-method',
  shadow: true
})
export class JustifiSezzlePaymentMethod {
  @State() installmentPlan: any;
  @State() sezzleCheckout: any;

  private checkoutService = new CheckoutService();
  private scriptRef: HTMLScriptElement;
  private sezzleButtonRef: HTMLButtonElement;
  private resolveSezzlePromise?: (payload: PaymentMethodPayload) => void;

  @Event({ eventName: 'justifi-payment-method-selected', bubbles: true })
  paymentMethodSelected: EventEmitter<SelectedPaymentMethod>;
  /** @deprecated Listen for `justifi-payment-method-selected`. Removed in the next major. */
  @Event({ eventName: 'paymentMethodOptionSelected', bubbles: true })
  paymentMethodSelectedLegacy: EventEmitter<PAYMENT_METHODS>;

  componentDidRender() {
    if (!this.scriptRef) return;

    this.scriptRef.onload = () => {
      this.sezzleButtonRef = document.createElement('button');
      this.initializeSezzleCheckout();
    };
  }

  @Method()
  async resolvePaymentMethod(insuranceValidation: any): Promise<PaymentMethodPayload> {
    if (!insuranceValidation.isValid) {
      return { validationError: true };
    }
    if (!this.sezzleButtonRef) {
      return { error: { code: 'sezzle_not_ready', message: 'Sezzle is not ready yet. Please try again.', decline_code: '' } };
    }

    // new promise per attempt so retries after cancel/failure re-open the popup
    const sezzlePromise = new Promise<PaymentMethodPayload>((resolve) => { this.resolveSezzlePromise = resolve; });
    this.sezzleButtonRef.click();
    return sezzlePromise;
  }

  private async createSezzleOrder(): Promise<string> {
    const fallback = 'Sezzle order could not be created.';
    console.log('[justifi-sezzle-payment-method] POST sezzle/orders', checkoutStore.checkoutId);
    const response = await this.checkoutService.createSezzleOrder(
      checkoutStore.authToken,
      checkoutStore.checkoutId,
    );
    if (response?.error) {
      const message = typeof response.error === 'string' ? response.error : response.error.message;
      throw new Error(message || fallback);
    }
    const checkoutUrl = response?.data?.provider_checkout_url;
    if (!checkoutUrl) throw new Error(fallback);

    return checkoutUrl;
  }

  @Method()
  async handleSelectionClick(): Promise<void> {
    checkoutStore.selectedPaymentMethod = { type: PAYMENT_METHODS.SEZZLE };
    emitPublic(
      this.paymentMethodSelected,
      this.paymentMethodSelectedLegacy,
      { type: PAYMENT_METHODS.SEZZLE },
      // the deprecated name shipped the bare string; keep it that way
      PAYMENT_METHODS.SEZZLE,
    );
  }

  initializeSezzleCheckout = () => {
    const amount = Number(checkoutStore.paymentAmount);
    const Checkout = (window as any).Checkout;
    const checkout = new Checkout({
      mode: 'popup',
      publicKey: checkoutStore.bnplProviderClientId,
      apiMode: checkoutStore.bnplProviderMode,
      apiVersion: checkoutStore.bnplProviderApiVersion,
    });
    checkout.sezzleButtonElement = this.sezzleButtonRef;
    checkout.init({
      onClick: async (event) => {
        event.preventDefault();
        try {
          checkoutStore.bnplProviderCheckoutUrl = await this.createSezzleOrder();
        } catch (error) {
          this.resolveSezzlePromise?.({ error: { code: SEZZLE_ORDER_CREATE_FAILED, message: error.message, decline_code: '' } });
          checkout.closeModal();
          return;
        }
        checkout.startCheckout({
          checkout_url: checkoutStore.bnplProviderCheckoutUrl,
        });
      },
      onComplete: (event) => this.resolveSezzlePromise?.({ bnpl: event.data }),
      onCancel: (event) => this.resolveSezzlePromise?.({ bnpl: event.data }),
      onFailure: (event) => this.resolveSezzlePromise?.({ bnpl: event.data }),
    });
    this.sezzleCheckout = checkout;
    this.installmentPlan = this.sezzleCheckout.getInstallmentPlan(amount);
  };

  render() {
    if (!checkoutStore.bnplEnabled) {
      console.warn('justifi-sezzle-payment-method: BNPL is not enabled for this account.');
      return null;
    }

    return (
      <StyledHost class="payment-method">
        <script
          src="https://checkout-sdk.sezzle.com/checkout.min.js"
          async={true}
          ref={(el) => (this.scriptRef = el)}>
        </script>

        <div>
          <div>Buy now, pay later with {sezzleLogo()}</div>
          {this.installmentPlan && (
            <small>
              <span>{this.installmentPlan?.installments.length}</span>&nbsp;
              <span>{this.installmentPlan.schedule} payments of</span>&nbsp;
              <span class="fw-bold">{formatCurrency(this.installmentPlan?.installments[0].amountInCents)}</span>
            </small>
          )}
        </div>
      </StyledHost>
    );
  }
}
