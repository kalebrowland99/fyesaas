import React from "react";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { STRIPE_PUBLISHABLE_KEY } from "../../lib/stripe";
import { CheckoutForm } from "./CheckoutForm";

// Initialize Stripe with the correct publishable key
const stripePromise = loadStripe(STRIPE_PUBLISHABLE_KEY);

interface PaymentFormWrapperProps {
  onCompleted: () => void;
}

export const PaymentFormWrapper: React.FC<PaymentFormWrapperProps> = ({
  onCompleted,
}) => {
  return (
    <Elements stripe={stripePromise}>
      <CheckoutForm onCompleted={onCompleted} />
    </Elements>
  );
};
