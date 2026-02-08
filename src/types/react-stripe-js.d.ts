declare module '@stripe/react-stripe-js' {
  import { Stripe, StripeElements, StripeElement } from '@stripe/stripe-js';
  import React from 'react';

  export interface ElementsContextValue {
    elements: StripeElements | null;
    stripe: Stripe | null;
  }

  export interface ElementsProviderProps {
    stripe: Promise<Stripe | null> | null;
    options?: any;
    children: React.ReactNode;
  }

  export function Elements(props: ElementsProviderProps): JSX.Element;

  export interface CardElementProps {
    options?: any;
    onChange?: (event: any) => void;
    onReady?: (element: StripeElement) => void;
    onBlur?: (event: any) => void;
    onFocus?: (event: any) => void;
  }

  export interface PaymentElementProps {
    options?: any;
    onChange?: (event: any) => void;
    onReady?: (element: StripeElement) => void;
  }

  export const CardElement: React.FC<CardElementProps>;
  export const PaymentElement: React.FC<PaymentElementProps>;
  export const CardNumberElement: React.FC<CardElementProps>;
  export const CardExpiryElement: React.FC<CardElementProps>;
  export const CardCvcElement: React.FC<CardElementProps>;

  export function useStripe(): Stripe | null;
  export function useElements(): StripeElements | null;
} 