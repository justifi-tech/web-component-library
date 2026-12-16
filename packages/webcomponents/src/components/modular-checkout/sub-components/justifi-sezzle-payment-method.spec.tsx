import { newSpecPage } from '@stencil/core/testing';
import { JustifiSezzlePaymentMethod } from './justifi-sezzle-payment-method';
import { checkoutStore } from '../../../store/checkout.store';
import { PAYMENT_METHODS } from '../ModularCheckout';
import { CheckoutService } from '../../../api/services/checkout.service';
import { IApiResponse, ISezzleOrder } from '../../../api';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const sezzleOrderResponse = (checkoutUrl: string): IApiResponse<ISezzleOrder> => ({
  id: 'bnpl_ord_1',
  type: 'bnpl_order',
  data: { provider_checkout_url: checkoutUrl, provider_order_id: 'sezzle_order_1' },
});

describe('justifi-sezzle-payment-method', () => {
  beforeEach(() => {
    checkoutStore.bnplEnabled = true;
    checkoutStore.paymentAmount = 1000;
    checkoutStore.bnplProviderClientId = 'client';
    checkoutStore.bnplProviderMode = 'sandbox';
    checkoutStore.bnplProviderApiVersion = 'v1';
    checkoutStore.bnplProviderCheckoutUrl = '';
    checkoutStore.authToken = 'wct_123';
    checkoutStore.checkoutId = 'cho_123';
  });

  it('does not render when BNPL is disabled', async () => {
    checkoutStore.bnplEnabled = false;

    const page = await newSpecPage({
      components: [JustifiSezzlePaymentMethod],
      html: `<justifi-sezzle-payment-method></justifi-sezzle-payment-method>`,
    });

    expect(page.root?.shadowRoot?.innerHTML).toBe('');
  });

  it('emits selection and sets store when handleSelectionClick called', async () => {
    const page = await newSpecPage({
      components: [JustifiSezzlePaymentMethod],
      html: `<justifi-sezzle-payment-method></justifi-sezzle-payment-method>`,
    });

    const root = page.root as HTMLElement;
    const legacy = jest.fn();
    const current = jest.fn();
    root.addEventListener('paymentMethodOptionSelected', legacy as any);
    root.addEventListener('justifi-payment-method-selected', current as any);

    const instance: any = page.rootInstance;
    await instance.handleSelectionClick();

    expect(current.mock.calls[0][0].detail).toEqual({ type: PAYMENT_METHODS.SEZZLE });
    // the deprecated name keeps the bare string it has always emitted
    expect(legacy.mock.calls[0][0].detail).toBe(PAYMENT_METHODS.SEZZLE);
    expect(checkoutStore.selectedPaymentMethod?.type).toBe(PAYMENT_METHODS.SEZZLE);
  });

  describe('resolvePaymentMethod', () => {
    let checkoutInstances: any[];
    let createSezzleOrder: jest.SpyInstance<Promise<IApiResponse<ISezzleOrder>>, [string, string]>;

    class MockSezzleCheckout {
      handlers: any;
      sezzleButtonElement: HTMLButtonElement;
      startCheckout = jest.fn();
      closeModal = jest.fn();
      getInstallmentPlan = jest.fn().mockReturnValue(undefined);
      init = jest.fn((handlers) => {
        this.handlers = handlers;
        this.sezzleButtonElement.addEventListener('click', handlers.onClick);
      });
      constructor() {
        checkoutInstances.push(this);
      }
    }

    beforeEach(() => {
      checkoutInstances = [];
      createSezzleOrder = jest
        .spyOn(CheckoutService.prototype, 'createSezzleOrder')
        .mockResolvedValue(sezzleOrderResponse('https://checkout/1'));
    });

    afterEach(() => {
      createSezzleOrder.mockRestore();
    });

    const setup = async () => {
      const page = await newSpecPage({
        components: [JustifiSezzlePaymentMethod],
        html: `<justifi-sezzle-payment-method></justifi-sezzle-payment-method>`,
      });
      (window as any).Checkout = MockSezzleCheckout;
      const instance: any = page.rootInstance;
      instance.scriptRef.onload();
      return { instance, checkout: checkoutInstances[0] };
    };

    it('returns validationError when invalid', async () => {
      const { instance, checkout } = await setup();

      expect(await instance.resolvePaymentMethod({ isValid: false })).toEqual({ validationError: true });
      expect(createSezzleOrder).not.toHaveBeenCalled();
      expect(checkout.startCheckout).not.toHaveBeenCalled();
    });

    it('returns error when Sezzle script not loaded', async () => {
      const page = await newSpecPage({
        components: [JustifiSezzlePaymentMethod],
        html: `<justifi-sezzle-payment-method></justifi-sezzle-payment-method>`,
      });
      const result = await (page.rootInstance as any).resolvePaymentMethod({ isValid: true });

      expect(result.error).toBeDefined();
    });

    it('creates the Sezzle order when the Sezzle button is clicked and opens the popup on its checkout_url', async () => {
      const { checkout } = await setup();

      checkout.sezzleButtonElement.click();
      await flush();

      expect(createSezzleOrder).toHaveBeenCalledWith('wct_123', 'cho_123');
      expect(checkout.startCheckout).toHaveBeenCalledWith({ checkout_url: 'https://checkout/1' });
    });

    it('creates the Sezzle order on submit and opens the popup on its checkout_url', async () => {
      const { instance, checkout } = await setup();

      const promise = instance.resolvePaymentMethod({ isValid: true });
      await flush();

      expect(createSezzleOrder).toHaveBeenCalledWith('wct_123', 'cho_123');
      expect(checkout.startCheckout).toHaveBeenCalledWith({ checkout_url: 'https://checkout/1' });

      checkout.handlers.onComplete({ data: { status: 'success' } });
      expect(await promise).toEqual({ bnpl: { status: 'success' } });
    });

    it('does not create the Sezzle order before submit', async () => {
      await setup();

      expect(createSezzleOrder).not.toHaveBeenCalled();
    });

    it('creates the order again on retry after cancel and opens the latest checkout_url', async () => {
      const { instance, checkout } = await setup();
      createSezzleOrder
        .mockResolvedValueOnce(sezzleOrderResponse('https://checkout/1'))
        .mockResolvedValueOnce(sezzleOrderResponse('https://checkout/2'));

      const first = instance.resolvePaymentMethod({ isValid: true });
      await flush();
      checkout.handlers.onCancel({ data: { status: 'cancelled' } });
      expect(await first).toEqual({ bnpl: { status: 'cancelled' } });

      const second = instance.resolvePaymentMethod({ isValid: true });
      await flush();
      checkout.handlers.onComplete({ data: { status: 'success' } });
      expect(await second).toEqual({ bnpl: { status: 'success' } });

      expect(createSezzleOrder).toHaveBeenCalledTimes(2);
      expect(checkout.startCheckout.mock.calls).toEqual([
        [{ checkout_url: 'https://checkout/1' }],
        [{ checkout_url: 'https://checkout/2' }],
      ]);
    });

    it('returns sezzle_order_create_failed and closes the Sezzle popup when the API returns an error', async () => {
      const { instance, checkout } = await setup();
      createSezzleOrder.mockResolvedValue({
        id: 'bnpl_ord_1',
        type: 'bnpl_order',
        data: null,
        error: { code: 'bnpl_order_create_failed', message: 'Sezzle order could not be created' },
      });

      const result = await instance.resolvePaymentMethod({ isValid: true });

      expect(result).toEqual({
        error: { code: 'sezzle_order_create_failed', message: 'Sezzle order could not be created', decline_code: '' },
      });
      expect(checkout.startCheckout).not.toHaveBeenCalled();
      expect(checkout.closeModal).toHaveBeenCalledTimes(1);
    });

    it('returns sezzle_order_create_failed and closes the Sezzle popup when the request throws', async () => {
      const { instance, checkout } = await setup();
      createSezzleOrder.mockRejectedValue(new Error('Request failed: 422'));

      const result = await instance.resolvePaymentMethod({ isValid: true });

      expect(result).toEqual({
        error: { code: 'sezzle_order_create_failed', message: 'Request failed: 422', decline_code: '' },
      });
      expect(checkout.startCheckout).not.toHaveBeenCalled();
      expect(checkout.closeModal).toHaveBeenCalledTimes(1);
    });
  });
});
