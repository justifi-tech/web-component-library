import { Component, h, Prop, State, Event, EventEmitter, Watch, Method } from '@stencil/core';
import { ComponentErrorEvent, ComponentFormStepCompleteEvent, validateRequiredProps } from '../../../../api/ComponentEvents';
import { makeGetBusiness, makePatchBusiness } from '../payment-provisioning-actions';
import { BusinessService } from '../../../../api/services/business.service';
import { additionalQuestionsSchema } from '../../schemas/business-additional-questions-schema';
import { FormController } from '../../../../ui-components/form/form';
import { AdditionalQuestions, IAdditionalQuestions } from '../../../../api/Business';
import { CURRENCY_MASK } from '../../../../utils/form-input-masks';
import { heading2 } from '../../../../styles/parts';
import { PaymentProvisioningLoading } from '../payment-provisioning-loading';
import { BusinessFormStep, businessServiceReceivedOptions } from '../../utils';
import { emitPublic } from '../../../../api/emit-public';

@Component({
  tag: 'additional-questions-form-step',
})
export class AdditionalQuestionsFormStep {
  @State() getBusiness: Function;
  @State() patchBusiness: Function;
  @State() formController: FormController;
  @State() errors: any = {};
  @State() additional_questions: IAdditionalQuestions = {};
  @State() recurringPayments: boolean = false;
  @State() isLoading: boolean = false;

  @Prop() authToken!: string;
  @Prop() businessId!: string;
  @Prop() allowOptionalFields?: boolean;

  @Watch('authToken')
  @Watch('businessId')
  propChanged() {
    this.initializeApi();
  }

  @Watch('additional_questions')
  recurringPaymentsWatcher(newValue: any) {
    if (newValue?.business_recurring_payments === 'Yes') {
      this.recurringPayments = true;
    } else {
      this.recurringPayments = false;
    }
  }

  @Event({ eventName: 'justifi-error', bubbles: true }) errorEvent: EventEmitter<ComponentErrorEvent>;
  /** @deprecated Listen for `justifi-error`. Removed in the next major. */
  @Event({ eventName: 'error-event', bubbles: true }) errorEventLegacy: EventEmitter<ComponentErrorEvent>;
  @Event({ eventName: 'justifi-form-step-complete', bubbles: true }) stepCompleteEvent: EventEmitter<ComponentFormStepCompleteEvent>;
  /** @deprecated Listen for `justifi-form-step-complete`. Removed in the next major. */
  @Event({ eventName: 'complete-form-step-event', bubbles: true }) stepCompleteEventLegacy: EventEmitter<ComponentFormStepCompleteEvent>;
  @Prop() loadingHandler?: (loading: boolean) => void;

  @Method()
  async validateAndSubmit({ onSuccess }) {
    this.formController.validateAndSubmit(() => this.sendData(onSuccess));
  }

  get patchPayload() {
    const formValues = new AdditionalQuestions(this.formController.values.getValue()).payload;
    return { additional_questions: formValues };
  }

  componentWillLoad() {
    this.initializeApi();
    this.formController = new FormController(additionalQuestionsSchema(this.allowOptionalFields));
    // Fetch before the first render, like every other step. Fetching in
    // componentDidLoad paints an interactive, empty form for a frame; anything
    // typed into it is thrown away when the response swaps the form out.
    this.getBusiness && this.getData();
  }

  componentDidLoad() {
    this.formController.errors.subscribe(errors => {
      this.errors = { ...errors };
    });
  }

  private initializeApi() {
    if (!validateRequiredProps(this.errorEvent, this.errorEventLegacy, {
      'auth-token': this.authToken,
      'business-id': this.businessId,
    })) {
      return;
    }

    this.getBusiness = makeGetBusiness({
      authToken: this.authToken,
      businessId: this.businessId,
      service: new BusinessService()
    });
    this.patchBusiness = makePatchBusiness({
      authToken: this.authToken,
      businessId: this.businessId,
      service: new BusinessService()
    });
  }

  private getData = () => {
    this.loadingHandler?.(true);
    this.isLoading = true;
    this.getBusiness({
      onSuccess: (response) => {
        this.additional_questions = new AdditionalQuestions(response.data.additional_questions || {});
        this.formController.setInitialValues({ ...this.additional_questions });
      },
      onError: ({ error, code, severity }) => {
        emitPublic(this.errorEvent, this.errorEventLegacy, {
          message: error,
          errorCode: code,
          severity: severity
        });
      },
      final: () => {
        this.loadingHandler?.(false);
        this.isLoading = false;
      }
    });
  }

  private sendData = (onSuccess: () => void) => {
    let submittedData;
    this.loadingHandler?.(true);
    this.patchBusiness({
      payload: this.patchPayload,
      onSuccess: (response) => {
        submittedData = response;
        onSuccess();
      },
      onError: ({ error, code, severity }) => {
        submittedData = error;
        emitPublic(this.errorEvent, this.errorEventLegacy, {
          message: error,
          errorCode: code,
          severity: severity
        });
      },
      final: () => {
        emitPublic(this.stepCompleteEvent, this.stepCompleteEventLegacy, { response: submittedData, formStep: BusinessFormStep.additionalQuestions });
        this.loadingHandler?.(false)
      }
    });
  }

  inputHandler = (name: string, value: string) => {
    this.formController.setValues({
      ...this.formController.values.getValue(),
      [name]: value,
    });
    this.additional_questions = new AdditionalQuestions({ ...this.formController.values.getValue(), [name]: value });
  }

  render() {
    const additionalQuestionsDefaultValue = this.formController.getInitialValues();

    if (this.isLoading) {
      return <PaymentProvisioningLoading />;
    }

    return (
      <form>
        <fieldset>
          <div class="d-flex align-items-center gap-2">
            <legend class="mb-0" part={heading2}>Additional Questions</legend>
            <form-control-tooltip helpText="This information helps us understand the business and identify and monitor trends to safeguard you and your customers." />
          </div>
          <hr class="mt-2" />
          <div class="row gy-3">
            <div class="col-12 col-md-6">
              <form-control-monetary-provisioning
                name="business_revenue"
                label="What is your business' estimated annual revenue from its primary business activities?"
                inputHandler={this.inputHandler}
                errorText={this.errors?.business_revenue}
                defaultValue={additionalQuestionsDefaultValue?.business_revenue}
                maskOptions={CURRENCY_MASK.WHOLE}
              />
            </div>
            <div class="col-12 col-md-6">
              <form-control-monetary-provisioning
                name="business_payment_volume"
                label="What is your business' annual credit card & ACH volume anticipated to process?"
                inputHandler={this.inputHandler}
                errorText={this.errors?.business_payment_volume}
                defaultValue={additionalQuestionsDefaultValue?.business_payment_volume}
                maskOptions={CURRENCY_MASK.WHOLE}
              />
            </div>
            <div class="col-12">
              <form-control-number
                name="business_average_transaction_amount"
                label="What is your average transaction size?"
                inputHandler={this.inputHandler}
                errorText={this.errors?.business_average_transaction_amount}
                defaultValue={additionalQuestionsDefaultValue?.business_average_transaction_amount}
              />
            </div>
            <div class="col-12">
              <form-control-select
                name="business_when_service_received"
                label="On average, how long after paying will your customers typically receive their goods or services?"
                inputHandler={this.inputHandler}
                errorText={this.errors?.business_when_service_received}
                options={businessServiceReceivedOptions}
                defaultValue={additionalQuestionsDefaultValue?.business_when_service_received}
              />
            </div>
            <div class="col-12">
              <form-control-text
                name="business_other_payment_details"
                label="Is there anything else you would like us to know about how your customers pay the business? (optional)"
                inputHandler={this.inputHandler}
                errorText={this.errors?.business_other_payment_details}
                defaultValue={additionalQuestionsDefaultValue?.business_other_payment_details}
              />
            </div>
          </div>
        </fieldset>
      </form>
    );
  }
}
