import React from 'react';
import { LineChart, Line, ResponsiveContainer, Tooltip } from 'recharts';
import { formatCurrency } from '../../../../lib/stripe';
import EmptyState from '../../../common/EmptyState';
import { NoDepositsIcon } from '../../icons';
import InfoIconWithTooltip from '../../../common/InfoIconWithTooltip';

interface EarningsSummaryProps {
  balance?: number;
  recentTransactions?: Array<{
    amount: number;
    [key: string]: any;
  }>;
  chartData: any[];
  isLoading?: boolean;
  timeFilter?: string;
}

export const EarningsSummary: React.FC<EarningsSummaryProps> = ({ 
  balance = 0, 
  recentTransactions = [], 
  chartData,
  isLoading = false,
  timeFilter
}) => {
  const summaryTitle = timeFilter ? `${timeFilter} Earnings` : "Earnings Summary";
  
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h3 className="text-lg font-medium text-gray-700">
          {summaryTitle}
        </h3>
        <InfoIconWithTooltip tooltipText={`A summary of your earnings for the selected period (${timeFilter || 'all time'}).`} />
      </div>
      
      <div className="space-y-1">
        <p className="text-sm text-gray-500">Paid Invoices</p>
        <h2 className="text-4xl font-bold">
          {formatCurrency(balance / 100 || 0)}
        </h2>
        <p className="text-gray-500">
          {recentTransactions.length > 0 
            ? `Last transaction: ${formatCurrency(recentTransactions[0]?.amount / 100 || 0)}` 
            : "No transactions yet"}
        </p>
      </div>
      
      <div className="h-32">
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
              <Line type="monotone" dataKey="paid" name="Paid" stroke="#6366F1" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
              <Tooltip content={() => null} wrapperStyle={{ outline: 'none', zIndex: 1000 }} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-gray-400 bg-gray-50 rounded">
            <p>No earnings data to display</p>
          </div>
        )}
      </div>
      
      {recentTransactions.length > 0 ? (
        <div className="space-y-2">
          <div className="text-gray-500 text-sm mb-1">Recent activity</div>
          <ul className="max-h-40 overflow-y-auto space-y-1">
            {recentTransactions.slice(0, 5).map((transaction, index) => (
              <li key={transaction.id || index} className="flex justify-between items-center p-2 hover:bg-gray-50 rounded-md">
                <div>
                  <div className="font-medium text-gray-700">{transaction.description || 'Payment Received'}</div>
                  {transaction.created && (
                     <div className="text-sm text-gray-500">{new Date(transaction.created).toLocaleDateString()}</div>
                  )}
                </div>
                <div className="text-right">
                  <div className="font-medium text-green-600">{formatCurrency(transaction.amount / 100)}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="pt-4 flex flex-col items-center justify-center">
           <EmptyState
             icon={<NoDepositsIcon />}
             description="No deposits found."
           />
        </div>
      )}
    </div>
  );
}; 