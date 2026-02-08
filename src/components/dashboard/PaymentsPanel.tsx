import React from 'react';
import Spinner from '../common/Spinner';

interface PaymentsPanelProps {
  balance?: number;
  currency?: string;
  onConnectStripe?: () => void;
  isConnected?: boolean;
  isLoading?: boolean;
  onCreateInvoice?: () => void;
}

export const PaymentsPanel: React.FC<PaymentsPanelProps> = ({
  balance = 0,
  currency = 'USD',
  onConnectStripe,
  isConnected = false,
  isLoading = false,
  onCreateInvoice
}) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount / 100); // Stripe amounts are in cents
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-6">
        <h3 className="text-lg font-medium mb-4">Payments</h3>
        
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-6">
            <Spinner size="h-8 w-8" />
            <p className="text-gray-500 mt-2">Loading payment information...</p>
          </div>
        ) : isConnected ? (
          <div>
            <div className="mb-6">
              <div className="text-sm text-gray-500 mb-1">Current Balance</div>
              <div className="text-2xl font-bold">{formatCurrency(balance)}</div>
            </div>
            
            <button
              onClick={onCreateInvoice}
              className="w-full bg-black text-white rounded-lg py-2 px-4 hover:bg-gray-800 transition"
            >
              Create Invoice
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center py-4">
            <p className="text-gray-500 mb-4 text-center">
              Connect your Stripe account to manage payments and invoices.
            </p>
            
            <button
              onClick={onConnectStripe}
              className="bg-blue-600 text-white rounded-lg py-2 px-4 hover:bg-blue-700 transition flex items-center"
            >
              <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24" fill="none">
                <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Connect Stripe
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
