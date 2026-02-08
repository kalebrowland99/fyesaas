declare module '@stripe/stripe-js' {
  export interface RedirectToCheckoutOptions {
    lineItems: Array<{
      price: string;
      quantity: number;
    }>;
    mode: 'subscription' | 'payment';
    successUrl: string;
    cancelUrl: string;
  }

  export interface StripeElement {
    // Basic methods for Stripe elements
    update(options: any): void;
    blur(): void;
    clear(): void;
    destroy(): void;
    focus(): void;
    unmount(): void;
  }

  export interface StripeElements {
    create(type: string, options?: any): StripeElement;
    getElement(type: string): StripeElement | null;
  }

  export interface StripeCardElement extends StripeElement {
    // Card specific methods
    on(event: string, handler: Function): void;
  }

  export interface StripePaymentMethodResult {
    paymentMethod?: {
      id: string;
      [key: string]: any;
    };
    error?: {
      type: string;
      message: string;
      code?: string;
    };
  }

  export interface StripePaymentIntentResult {
    paymentIntent?: {
      id: string;
      status: string;
      [key: string]: any;
    };
    error?: {
      type: string;
      message: string;
      code?: string;
    };
  }

  export interface Stripe {
    elements(options?: any): StripeElements;
    redirectToCheckout(options: RedirectToCheckoutOptions): Promise<{ error?: { message: string } }>;
    confirmCardPayment(clientSecret: string, data?: any): Promise<StripePaymentIntentResult>;
    createPaymentMethod(options: any): Promise<StripePaymentMethodResult>;
    retrievePaymentIntent(clientSecret: string): Promise<StripePaymentIntentResult>;
    [key: string]: any;
  }

  export function loadStripe(publishableKey: string, options?: any): Promise<Stripe | null>;
} 