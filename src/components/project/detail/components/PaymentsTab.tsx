import React from 'react';
import { Plus } from 'lucide-react';
import FormButton from '../../../common/FormButton';

const PaymentsTab: React.FC = () => {
    return (
        <div className="bg-white rounded-lg p-6 shadow">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Payments</h2>
            {/* Add Create Invoice Button */}
            <div className="flex flex-col items-center text-center">
                <p className="text-gray-500 mb-6">No payments recorded yet. You can create an invoice on Stripe.</p>
                <FormButton
                    variant="primary"
                    onClick={() => window.open('https://dashboard.stripe.com/invoices/create', '_blank')}
                    icon={<Plus className="w-5 h-5 mr-2 -ml-1" />}
                >
                    Create Invoice on Stripe
                </FormButton>
            </div>
        </div>
    );
};

export default PaymentsTab; 