import React from 'react';
import { StripeCustomer } from '../types';

interface StripeCustomerCardProps {
  customer: StripeCustomer;
  onInvoiceClick: () => void; // Added prop for handling invoice click
  isReadOnly?: boolean; // Added isReadOnly prop
}

const StripeCustomerCard: React.FC<StripeCustomerCardProps> = ({ customer, onInvoiceClick, isReadOnly = false }) => (
  <div className="p-4 border border-gray-200 rounded-lg mb-4 hover:shadow-md transition-shadow">
    <div>
      <h3 className="font-medium text-gray-900">{customer.name || 'Unnamed Customer'}</h3>
      <p className="text-sm text-gray-600">{customer.email}</p>
      {customer.phone && <p className="text-sm text-gray-600">{customer.phone}</p>}
      {customer.created && (
        <p className="text-xs text-gray-500 mt-2">
          Customer since {new Date(customer.created * 1000).toLocaleDateString()}
        </p>
      )}
    </div>
    {!isReadOnly && (
      <div className="flex justify-end mt-3">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onInvoiceClick(); // Use the prop here
          }}
          className="px-4 py-1.5 text-xs bg-black text-white rounded hover:bg-gray-800 uppercase font-medium tracking-wider"
        >
          Create Invoice
        </button>
      </div>
    )}
  </div>
);

export default StripeCustomerCard; 