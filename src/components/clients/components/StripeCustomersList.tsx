import React from 'react';
import { StripeCustomer } from '../types';
import EmptyState from '../../common/EmptyState';
import { NoStripeCustomersIcon } from '../icons';
import Spinner from '../../common/Spinner';

interface StripeCustomersListProps {
  loadingStripeCustomers: boolean;
  stripeError: string | null;
  stripeConnected: boolean;
  stripeCustomers: StripeCustomer[];
  searchQuery: string;
  fetchStripeCustomers: () => Promise<void>;
  handleCreateInvoice: () => void;
  setIsInvoiceModalOpen: (isOpen: boolean) => void;
  isReadOnly?: boolean;
  hideTitle?: boolean;
}

const StripeCustomersList: React.FC<StripeCustomersListProps> = ({
  loadingStripeCustomers,
  stripeError,
  stripeConnected,
  stripeCustomers,
  searchQuery,
  fetchStripeCustomers,
  handleCreateInvoice,
  setIsInvoiceModalOpen,
  isReadOnly = false,
  hideTitle = false,
}) => {
  if (loadingStripeCustomers) {
    return (
      <div className="flex flex-col justify-center items-center py-6">
        <Spinner size="h-8 w-8" />
        <p className="mt-2 text-gray-600">Loading customers from Stripe...</p>
      </div>
    );
  }

  if (stripeError) {
    return (
      <div className="text-center py-6">
        <div className="bg-red-50 p-4 rounded-lg mb-4">
          <p className="text-red-700">{stripeError}</p>
        </div>
        <button
          onClick={fetchStripeCustomers}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!stripeConnected) {
    return (
      <EmptyState 
        icon={<NoStripeCustomersIcon />}
        description="Connect your Stripe account to manage customers and invoicing."
      />
    );
  }

  const filteredCustomers = searchQuery
    ? stripeCustomers.filter(
        customer =>
          (customer.name && customer.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (customer.email && customer.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (customer.phone && customer.phone.includes(searchQuery))
      )
    : stripeCustomers;

  if (stripeCustomers.length === 0) {
    return (
      <>
        {!hideTitle && (
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-medium">Stripe Customers</h3>
          </div>
        )}
        <EmptyState 
          icon={<NoStripeCustomersIcon />}
          description="No customers found in your Stripe account. Create an invoice to add a new customer, or existing customers will appear after their first payment."
          buttonText={!isReadOnly ? "Create Invoice" : undefined}
          onButtonClick={!isReadOnly ? handleCreateInvoice : undefined}
        />
      </>
    );
  }
  
  if (filteredCustomers.length === 0 && searchQuery) {
     return (
      <>
        {!hideTitle && (
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-medium">Stripe Customers</h3>
          </div>
        )}
        <EmptyState 
          icon={<NoStripeCustomersIcon />}
          description={`No Stripe customers found matching "${searchQuery}".`}
        />
      </>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm">
      {!hideTitle && (
        <div className="p-4 border-b flex justify-between items-center">
          <h3 className="text-lg font-semibold">Stripe Customers ({filteredCustomers.length})</h3>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Phone</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Customer Since</th>
              {!isReadOnly && <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredCustomers.map(customer => (
              <tr key={customer.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">{customer.name || 'N/A'}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-500">{customer.email || 'N/A'}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-500">{customer.phone || 'N/A'}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-500">
                    {customer.created ? new Date(customer.created * 1000).toLocaleDateString() : 'N/A'}
                  </div>
                </td>
                {!isReadOnly && (
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        onClick={() => setIsInvoiceModalOpen(true)}
                        className="text-gray-500 hover:text-blue-600 transition-colors"
                        title="Create Invoice"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => window.open(`https://dashboard.stripe.com/customers/${customer.id}`, '_blank', 'noopener,noreferrer')}
                        className="text-gray-500 hover:text-green-600 transition-colors"
                        title="View in Stripe"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default StripeCustomersList; 