import React, { useState } from 'react';
import { EarningsSummary } from './panels/EarningsSummary';
import { UpcomingInvoices } from './panels/UpcomingInvoices';
import { OverdueInvoices } from './panels/OverdueInvoices';
import { StripeDashboardData } from '../../../lib/stripe';
import Button from '../../common/Button';
import Spinner from '../../common/Spinner';

interface StripeBoardProps {
  stripeDashboard: StripeDashboardData | null;
  invoices: {
    paid: any[];
    upcoming: any[];
    overdue: any[];
  };
  paidChartData: any[];
  upcomingChartData: any[];
  overdueChartData: any[];
  currentPeriodGrossVolume?: number;
  recentTransactionsForDisplay?: any[];
  stripeConnected: boolean;
  connectLoading: boolean;
  stripeDataLoading?: boolean;
  handleGoToPayments: (e: React.MouseEvent) => void;
  handleOpenInvoiceModal: () => void;
  disconnectStripeAccount?: () => Promise<void>;
  timeFilter: string;
  setTimeFilter: (filter: string) => void;
  periodFilter: string;
  setPeriodFilter: (filter: string) => void;
  showFilterDropdown: boolean;
  setShowFilterDropdown: (show: boolean) => void;
}

const StripeBoard: React.FC<StripeBoardProps> = ({
  stripeDashboard,
  invoices,
  paidChartData,
  upcomingChartData,
  overdueChartData,
  currentPeriodGrossVolume,
  recentTransactionsForDisplay,
  stripeConnected,
  connectLoading,
  stripeDataLoading = false,
  handleGoToPayments,
  handleOpenInvoiceModal,
  disconnectStripeAccount,
  timeFilter,
  setTimeFilter,
  periodFilter,
  setPeriodFilter,
  showFilterDropdown,
  setShowFilterDropdown
}) => {
  const [disconnectLoading, setDisconnectLoading] = useState(false);
  const [showDisconnectModal, setShowDisconnectModal] = useState(false);

  const handleDisconnect = async (e: React.MouseEvent) => {
    e.preventDefault();
    setShowDisconnectModal(true);
  };

  const confirmDisconnect = async () => {
    if (disconnectStripeAccount) {
      setDisconnectLoading(true);
      try {
        await disconnectStripeAccount();
      } finally {
        setDisconnectLoading(false);
        setShowDisconnectModal(false);
      }
    }
  };

  const SkeletonPanel = () => (
    <div className="space-y-4 animate-pulse">
      <div className="h-6 bg-gray-200 rounded w-2/3"></div>
      <div className="space-y-2">
        <div className="h-4 bg-gray-200 rounded w-1/3"></div>
        <div className="h-10 bg-gray-200 rounded w-1/2"></div>
        <div className="h-4 bg-gray-200 rounded w-1/4"></div>
      </div>
      <div className="h-32 bg-gray-100 rounded"></div>
      <div className="h-4 bg-gray-200 rounded w-1/2"></div>
    </div>
  );

  return (
    <div id="payments-section" className="mb-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        {stripeConnected ? (
          <div>
            <div className="flex justify-between items-center p-4 border-b border-gray-100">
              <div className="flex gap-2">
                <button
                  className={`px-4 py-2 text-sm font-medium ${timeFilter === "Last 3 months" ? "bg-gray-100 text-gray-800" : "bg-white border border-gray-200 text-gray-600"} rounded-md hover:bg-gray-50`}
                  onClick={() => setTimeFilter("Last 3 months")}
                  disabled={stripeDataLoading}
                >
                  Last 3 months
                </button>
                <div className="relative">
                  <button
                    className="px-4 py-2 text-sm font-medium bg-white border border-gray-200 text-gray-800 rounded-md hover:bg-gray-50 flex items-center gap-1"
                    onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                    disabled={stripeDataLoading}
                  >
                    {periodFilter}
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {showFilterDropdown && (
                    <div className="absolute z-10 mt-1 w-36 bg-white rounded-md shadow-lg border border-gray-200">
                      <div className="py-1">
                        <button
                          className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          onClick={() => {
                            setPeriodFilter("Daily");
                            setShowFilterDropdown(false);
                          }}
                        >
                          Daily
                        </button>
                        <button
                          className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          onClick={() => {
                            setPeriodFilter("Weekly");
                            setShowFilterDropdown(false);
                          }}
                        >
                          Weekly
                        </button>
                        <button
                          className={`block w-full text-left px-4 py-2 text-sm ${periodFilter === "Monthly" ? "text-blue-600 bg-blue-50" : "text-gray-700 hover:bg-gray-100"} flex items-center`}
                          onClick={() => {
                            setPeriodFilter("Monthly");
                            setShowFilterDropdown(false);
                          }}
                        >
                          {periodFilter === "Monthly" && (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                          Monthly
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={disconnectLoading ? undefined : handleDisconnect}
                  className={`bg-[#5433FF] hover:bg-[#4825e0] flex items-center ${disconnectLoading ? 'opacity-70' : ''}`}
                  disabled={disconnectLoading}
                >
                  {disconnectLoading ? (
                    <span className="flex items-center justify-center">
                      <Spinner size="h-4 w-4" />
                      <span className="ml-2">Disconnecting...</span>
                    </span>
                  ) : "Connected"}
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6">
              {stripeDataLoading ? (
                <div className="col-span-1 md:col-span-3 flex justify-center items-center py-10">
                  <Spinner size="h-10 w-10" />
                </div>
              ) : (
                <>
                  <EarningsSummary
                    balance={currentPeriodGrossVolume !== undefined ? currentPeriodGrossVolume : stripeDashboard?.balance?.available}
                    recentTransactions={recentTransactionsForDisplay || stripeDashboard?.recentTransactions || []}
                    chartData={paidChartData}
                    isLoading={stripeDataLoading}
                    timeFilter={timeFilter}
                  />

                  <UpcomingInvoices
                    invoices={invoices.upcoming}
                    chartData={upcomingChartData}
                    onCreateInvoice={handleOpenInvoiceModal}
                    isLoading={stripeDataLoading}
                  />

                  <OverdueInvoices
                    invoices={invoices.overdue}
                    chartData={overdueChartData}
                    onCreateInvoice={handleOpenInvoiceModal}
                    isLoading={stripeDataLoading}
                  />
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="p-6 text-center">
            <div className="max-w-lg mx-auto">
              <h3 className="text-xl font-medium mb-2">Connect your Stripe account</h3>
              <p className="text-gray-600 mb-4">
                Connect your Stripe account to create invoices, accept payments, and track your earnings all in one place.
              </p>
              <Button
                onClick={connectLoading ? undefined : handleGoToPayments}
                className={`bg-[#5167FC] hover:bg-[#4257ec] flex items-center mx-auto connect-stripe-button ${connectLoading ? 'opacity-70' : ''}`}
                size="lg"
                disabled={connectLoading}
              >
                {connectLoading ? (
                  <span className="flex items-center justify-center">
                    <Spinner size="h-5 w-5" />
                    <span className="ml-2">Connecting...</span>
                  </span>
                ) : "Connect Stripe"}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Disconnect confirmation modal */}
      {showDisconnectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full">
            <h3 className="text-lg font-medium mb-4">Disconnect Stripe Account</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to disconnect your Stripe account? This will remove all saved account information.
            </p>
            <div className="flex justify-end gap-3">
              <button
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                onClick={() => setShowDisconnectModal(false)}
                disabled={disconnectLoading}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
                onClick={confirmDisconnect}
                disabled={disconnectLoading}
              >
                {disconnectLoading ? (
                  <span className="flex items-center justify-center">
                    <Spinner size="h-4 w-4" />
                    <span className="ml-2">Disconnecting...</span>
                  </span>
                ) : "Disconnect"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StripeBoard; 