import React from 'react';
import { LineChart, Line, ResponsiveContainer, Tooltip } from 'recharts';
import { formatCurrency, formatStripeDate } from '../../../../lib/stripe';
import EmptyState from '../../../common/EmptyState';
import { NoUpcomingInvoicesIcon } from '../../icons';
import TextButton from '../../../common/TextButton';
import InfoIconWithTooltip from '../../../common/InfoIconWithTooltip';

interface Invoice {
  id: string;
  customer_name?: string;
  due_date?: number;
  amount_due: number;
  status: string;
}

interface UpcomingInvoicesProps {
  invoices: Invoice[];
  chartData: any[];
  onCreateInvoice: () => void;
  isLoading?: boolean;
}

export const UpcomingInvoices: React.FC<UpcomingInvoicesProps> = ({ 
  invoices = [], 
  chartData,
  onCreateInvoice,
  isLoading = false
}) => {
  // Calculate total due amount
  const totalDueAmount = invoices.reduce((sum, invoice) => sum + invoice.amount_due / 100, 0);
  
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-medium text-gray-700">Upcoming Invoices</h3>
          <InfoIconWithTooltip tooltipText="Shows invoices that are due soon or currently open." />
        </div>
        <div>
          <TextButton 
            onClick={onCreateInvoice} 
            disabled={isLoading}
            className="text-sm px-3 py-1 flex items-center gap-1"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            <span>Create Invoice</span>
          </TextButton>
        </div>
      </div>
      
      <div className="space-y-1">
        <p className="text-sm text-gray-500">Upcoming amount</p>
        <h2 className="text-4xl font-bold">{formatCurrency(totalDueAmount)}</h2>
        <p className="text-gray-500">{invoices.length} {invoices.length === 1 ? 'invoice' : 'invoices'}</p>
      </div>
      
      <div className="h-32">
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
              <Line type="monotone" dataKey="upcoming" name="Upcoming" stroke="#3B82F6" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
              <Tooltip content={() => null} wrapperStyle={{ outline: 'none', zIndex: 1000 }} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-gray-400 bg-gray-50 rounded">
            <p>No invoice data to display</p>
          </div>
        )}
      </div>
      
      {invoices.length > 0 ? (
        <div className="max-h-40 overflow-y-auto">
          {invoices.map((invoice) => (
            <div key={invoice.id} className="flex justify-between items-center p-2 hover:bg-gray-50 rounded-md">
              <div>
                <div className="font-medium">{invoice.customer_name || 'Customer'}</div>
                <div className="text-sm text-gray-500">Due: {invoice.due_date ? formatStripeDate(invoice.due_date * 1000) : 'Not set'}</div>
              </div>
              <div className="text-right">
                <div className="font-medium">{formatCurrency(invoice.amount_due / 100)}</div>
                <div className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">{invoice.status === 'draft' ? 'Draft' : 'Open'}</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="pt-4 flex flex-col items-center justify-center"> 
          <EmptyState 
            icon={<NoUpcomingInvoicesIcon />} 
            description="No upcoming invoices found."
            buttonText="Create Invoice"
            onButtonClick={onCreateInvoice}
          />
        </div>
      )}
    </div>
  );
}; 