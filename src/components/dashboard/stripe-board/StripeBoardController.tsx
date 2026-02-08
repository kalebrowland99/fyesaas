import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../../lib/supabase';
import {
  initiateStripeConnect,
  checkStripeConnectStatus,
  fetchStripeDashboardData,
  createStripeInvoice,
  fetchStripeInvoices
} from "../../../lib/stripe";
import { StripeBoard } from './index';

interface StripeBoardControllerProps {
  userId: string | undefined;
  setToastText?: (toast: { type: 'success' | 'error', message: string }) => void;
  setShowToast?: (show: boolean) => void;
  setIsInvoiceModalOpen?: (isOpen: boolean) => void;
  onBookingsValueChange?: (value: number) => void;
  onStripeConnectionChange?: (connected: boolean) => void;
}

interface StripeCustomer {
  id: string;
  name?: string;
  email?: string;
}

interface StripeProduct {
  id: string;
  name: string;
  active: boolean;
  description?: string;
  default_price?: string;
  prices?: any[];
}

export const StripeBoardController: React.FC<StripeBoardControllerProps> = ({
  userId,
  setToastText,
  setShowToast,
  setIsInvoiceModalOpen,
  onBookingsValueChange,
  onStripeConnectionChange
}) => {
  // Stripe-related state
  const [stripeConnected, setStripeConnected] = useState<boolean>(false);
  const [connectLoading, setConnectLoading] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [stripeDashboard, setStripeDashboard] = useState<any>(null);
  const [stripeDataLoading, setStripeDataLoading] = useState<boolean>(false);
  const [stripeError, setStripeError] = useState<string | null>(null);
  const [stripeAccountId, setStripeAccountId] = useState<string | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("");
  const [customers, setCustomers] = useState<StripeCustomer[]>([]);
  const [products, setProducts] = useState<StripeProduct[]>([]);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [loadingInvoiceData, setLoadingInvoiceData] = useState(false);
  const [showInvoiceDetails, setShowInvoiceDetails] = useState(false);
  const [invoiceDescription, setInvoiceDescription] = useState("");
  const [invoiceQuantity, setInvoiceQuantity] = useState(1);
  const [invoiceNotes, setInvoiceNotes] = useState("");
  const [invoiceDueDate, setInvoiceDueDate] = useState(() => {
    // Set default due date to 30 days from now
    const date = new Date();
    date.setDate(date.getDate() + 30);
    return date.toISOString().split('T')[0]; // Format as YYYY-MM-DD
  });
  const [invoices, setInvoices] = useState<{
    paid: any[];
    upcoming: any[];
    overdue: any[];
  }>({ paid: [], upcoming: [], overdue: [] });
  const [invoicesLoading, setInvoicesLoading] = useState(false);
  const [bookings2025Value, setBookings2025Value] = useState<number>(0);

  // UI filter state
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [timeFilter, setTimeFilter] = useState("Last 3 months");
  const [periodFilter, setPeriodFilter] = useState("Monthly");

  // Derive displayable transactions from paid invoices
  const displayablePaidTransactions = useMemo(() => {
    if (!invoices.paid || invoices.paid.length === 0) {
      return [];
    }
    // Sort by creation date descending to get the most recent
    const sortedPaidInvoices = [...invoices.paid].sort((a, b) => (b.created || 0) - (a.created || 0));

    return sortedPaidInvoices.slice(0, 5).map(invoice => ({
      id: invoice.id, // Keep id for potential key prop
      amount: invoice.amount_paid || invoice.total || 0, // Use amount_paid or total
      status: 'succeeded', // Assuming these are all successfully paid
      created: (invoice.status_transitions?.paid_at || invoice.created || invoice.date || Date.now() / 1000) * 1000, // Ensure we have a timestamp, default to now if missing for some reason
      currency: invoice.currency,
      description: `Invoice ${invoice.number || invoice.id.slice(0, 7)} paid`, // Create a meaningful description
      customer: invoice.customer_name || invoice.customer || null,
      type: 'charge', // Treat these as charges for display purposes
    }));
  }, [invoices.paid]);

  // Function to connect to Stripe
  const handleGoToPayments = async (e: React.MouseEvent) => {
    e.preventDefault();

    // If already connected to Stripe, don't do anything
    if (stripeConnected) {
      return;
    }

    setConnectLoading(true);
    setConnectError(null);

    try {
      console.log('Initiating Stripe Connect onboarding...');

      // Check if Supabase URL environment variable is available
      if (!import.meta.env.VITE_SUPABASE_URL) {
        throw new Error('Configuration error: Supabase URL not configured');
      }

      const onboardingUrl = await initiateStripeConnect();

      if (!onboardingUrl) {
        throw new Error('Failed to get onboarding URL');
      }

      console.log('Received onboarding URL:', onboardingUrl);
      window.location.href = onboardingUrl;
    } catch (error: any) {
      console.error('Error setting up payments:', error);

      // Handle different error types
      if (error.message?.includes('platform profile')) {
        setConnectError('Platform setup required. Please contact support to complete the Stripe Connect setup.');
      } else if (error.message?.includes('Configuration error')) {
        setConnectError(`Configuration error: ${error.message || 'Unknown configuration issue'}. Please contact support.`);
      } else if (error.message?.includes('Authentication failed')) {
        setConnectError('Authentication failed. Please try logging out and back in.');
      } else if (error.message?.includes('Failed to connect')) {
        setConnectError('Connection error. Please check your internet connection and try again.');
      } else if (error.message?.includes('Supabase URL not configured')) {
        // This is a developer configuration issue - show a more detailed message
        setConnectError('Payment setup is temporarily unavailable. Development environment issue: Supabase URL not configured.');
        console.error('Developer note: VITE_SUPABASE_URL environment variable is missing');
      } else {
        setConnectError(`Failed to set up payments: ${error.message || 'Unknown error'}. Please try again later.`);
      }
    } finally {
      setConnectLoading(false);
    }
  };

  // Check Stripe Connect status
  const checkStripeStatus = async () => {
    try {
      console.log('Checking Stripe Connect status...');
      const status = await checkStripeConnectStatus();
      setStripeConnected(status.connected);
      
      // Notify parent component of connection status change
      if (onStripeConnectionChange) {
        onStripeConnectionChange(status.connected);
      }

      // Store the account_id if available
      if (status.account_id) {
        console.log('Found Stripe account ID:', status.account_id);
        setStripeAccountId(status.account_id);
      }

      // Set any error message from the response
      if (status.error) {
        setStripeError(status.error);
      } else {
        setStripeError(null);
      }

      if (status.connected && !status.details_submitted) {
        // Show a message that onboarding is incomplete
        console.log('Onboarding incomplete');
      }

      // If connected, load stripe dashboard data
      if (status.connected) {
        loadStripeDashboardData();
      }
    } catch (error) {
      console.error('Error checking Stripe status:', error);

      // Set a more user-friendly error state
      setStripeError('Unable to connect to Stripe services. This feature may be unavailable in development mode.');

      // Ensure the UI doesn't wait for a Stripe connection
      setStripeConnected(false);
      
      // Notify parent component of connection status change
      if (onStripeConnectionChange) {
        onStripeConnectionChange(false);
      }
    }
  };

  // Load Stripe dashboard data
  const loadStripeDashboardData = async () => {
    try {
      setStripeDataLoading(true);
      const data = await fetchStripeDashboardData();
      setStripeDashboard(data);
    } catch (error) {
      console.error('Error loading Stripe dashboard data:', error);
    } finally {
      setStripeDataLoading(false);
    }
  };

  // Add function to handle opening the invoice modal
  const handleOpenInvoiceModal = () => {
    // Only open the modal if the user is connected to Stripe
    if (!stripeDashboard?.connectStatus.connected) {
      if (setToastText && setShowToast) {
        setToastText({
          type: 'error',
          message: 'Please connect your Stripe account first'
        });
        setShowToast(true);
      }
      return;
    }

    // Open the invoice modal
    if (setIsInvoiceModalOpen) {
      setIsInvoiceModalOpen(true);
    }
  };

  // Add function to load invoices
  const loadInvoices = async () => {
    try {
      setInvoicesLoading(true);
      const invoicesData = await fetchStripeInvoices();
      setInvoices(invoicesData);
    } catch (error) {
      console.error("Error loading invoices:", error);
    } finally {
      setInvoicesLoading(false);
    }
  };

  // Calculate 2025 Bookings Value from invoices
  useEffect(() => {
    let total2025Paid = 0;
    // Use amount_paid for paid invoices, converting from cents to dollars
    const calculatePaidValue = (invoice: any) => (invoice.amount_paid || 0) / 100; 

    console.log("[BookingsValue] Calculating for 2025 from PAID invoices. Total paid invoices:", invoices.paid.length);

    invoices.paid.forEach(invoice => {
      // Check if the payment date (status_transitions.paid_at) is in 2025
      // Stripe API returns timestamps in seconds, convert to milliseconds
      let paymentDateTimestamp = invoice.status_transitions?.paid_at || invoice.created;
      
      if (paymentDateTimestamp) {
        const paymentDate = new Date(paymentDateTimestamp * 1000);
        console.log(`[BookingsValue] Paid Invoice ID: ${invoice.id}, Payment Date: ${paymentDate.toISOString()}, Amount Paid: ${invoice.amount_paid}`);
        if (paymentDate.getFullYear() === 2025) {
          const value = calculatePaidValue(invoice);
          total2025Paid += value;
          console.log(`[BookingsValue] Added to 2025 total: ${value}. New total: ${total2025Paid}`);
        }
      } else {
        console.log(`[BookingsValue] Paid Invoice ID: ${invoice.id} skipped, no valid payment date (paid_at or created).`);
      }
    });

    console.log(`[BookingsValue] Final calculated 2025 paid bookings: $${total2025Paid}`);
    setBookings2025Value(total2025Paid);

    // Pass the updated value to the parent Dashboard component
    if (onBookingsValueChange) {
      console.log("[BookingsValue] Calling onBookingsValueChange with:", total2025Paid);
      onBookingsValueChange(total2025Paid);
    }
  }, [invoices.paid, onBookingsValueChange]); // Depend only on paid invoices and the callback

  // Effect to notify parent about bookings value change
  useEffect(() => {
    if (onBookingsValueChange) {
      onBookingsValueChange(bookings2025Value);
    }
  }, [bookings2025Value, onBookingsValueChange]);

  // Function to handle Stripe account disconnection
  const disconnectStripeAccount = async () => {
    try {
      setConnectLoading(true);
      setConnectError(null);

      // Ensure Supabase URL environment variable is available
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
      if (!supabaseUrl) {
        throw new Error('Configuration error: Missing Supabase URL');
      }

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      // Call the edge function to disconnect Stripe (with disconnect=true parameter)
      const response = await fetch(`${supabaseUrl}/functions/v1/stripe-connect?disconnect=true`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to disconnect Stripe account');
      }

      // Reset state for Stripe connection
      setStripeConnected(false);
      setStripeDashboard(null);
      setInvoices({ paid: [], upcoming: [], overdue: [] });
      setStripeAccountId(null);

      // Show success message
      if (setToastText && setShowToast) {
        setToastText({
          type: 'success',
          message: 'Stripe account successfully disconnected'
        });
        setShowToast(true);
      }

    } catch (error: any) {
      console.error('Error disconnecting Stripe account:', error);
      setConnectError(`Failed to disconnect Stripe account: ${error.message || 'Unknown error'}`);

      // Show error toast
      if (setToastText && setShowToast) {
        setToastText({
          type: 'error',
          message: `Failed to disconnect Stripe account: ${error.message || 'Unknown error'}`
        });
        setShowToast(true);
      }
    } finally {
      setConnectLoading(false);
    }
  };

  // Prepare data for the monthly earnings chart
  const prepareChartData = () => {
    const now = new Date();
    let chartStartDate = new Date(now); // Renamed to avoid confusion with invoice.startDate
    let chartEndDate = new Date(now);   // This will be the TRUE end of our observation window

    // Determine chartStartDate and chartEndDate based on timeFilter
    switch (timeFilter) {
      case "Last 7 days":
        chartStartDate.setDate(now.getDate() - 7);
        // chartEndDate is already now, which is fine for daily/weekly over last 7 days
        break;
      case "Last 30 days":
        chartStartDate.setDate(now.getDate() - 30);
        // chartEndDate is already now
        break;
      case "Last 3 months":
      default:
        chartStartDate.setMonth(now.getMonth() - 3);
        // For "Last 3 months", chartEndDate should go to the end of the current month
        // to include all upcoming items in the current month if it's part of the window.
        chartEndDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        break;
      case "Last 12 months":
        chartStartDate.setFullYear(now.getFullYear() - 1);
        // Similarly, chartEndDate should go to the end of the current month.
        chartEndDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        break;
    }
    chartStartDate.setHours(0, 0, 0, 0); // Set to start of the day
    chartEndDate.setHours(23, 59, 59, 999); // Set to end of the day for the determined chartEndDate

    const relevantInvoices = invoices.paid.filter(invoice => {
      const invoiceDate = new Date((invoice.created || invoice.status_transitions?.paid_at || invoice.date) * 1000);
      return invoiceDate >= chartStartDate && invoiceDate <= chartEndDate;
    });

    const aggregatedData: { name: string; paid: number; upcoming: number; overdue: number }[] = [];

    if (periodFilter === "Monthly") {
      const monthMap = new Map<string, { paid: number; upcoming: number; overdue: number }>();
      let currentMonthIter = new Date(chartStartDate.getFullYear(), chartStartDate.getMonth(), 1);
      while (currentMonthIter <= chartEndDate) { // Iterate up to the adjusted chartEndDate
        const monthYearKey = `${currentMonthIter.toLocaleString('default', { month: 'short' })} ${currentMonthIter.getFullYear()}`;
        monthMap.set(monthYearKey, { paid: 0, upcoming: 0, overdue: 0 });
        currentMonthIter.setMonth(currentMonthIter.getMonth() + 1);
      }

      relevantInvoices.forEach(invoice => { // These are paid invoices
        const invoiceDate = new Date((invoice.created || invoice.status_transitions?.paid_at || invoice.date) * 1000);
        const monthYearKey = `${invoiceDate.toLocaleString('default', { month: 'short' })} ${invoiceDate.getFullYear()}`;
        const entry = monthMap.get(monthYearKey);
        if (entry) {
          entry.paid += ((invoice.amount_paid || invoice.total || 0) / 100);
        }
      });

      invoices.upcoming.forEach(invoice => {
        if (!invoice.due_date) {
          console.log('[DEBUG] Skipping upcoming invoice, no due_date:', invoice.id);
          return;
        }
        const dueDate = new Date(invoice.due_date * 1000);
        console.log('[DEBUG] Processing upcoming invoice:', invoice.id, 'Due:', dueDate, 'Amount:', invoice.amount_due, 'Current chartStartDate:', chartStartDate, 'Current chartEndDate:', chartEndDate);

        if (dueDate >= chartStartDate && dueDate <= chartEndDate) {
          const monthYearKey = `${dueDate.toLocaleString('default', { month: 'short' })} ${dueDate.getFullYear()}`;
          console.log('[DEBUG] MonthKey for upcoming:', monthYearKey, 'Invoice ID:', invoice.id);
          const entry = monthMap.get(monthYearKey);
          if (entry) {
            console.log('[DEBUG] Found entry for monthKey:', monthYearKey, 'Current upcoming value:', entry.upcoming, 'Adding amount:', invoice.amount_due / 100);
            entry.upcoming += (invoice.amount_due / 100);
            console.log('[DEBUG] New upcoming value for monthKey:', monthYearKey, 'is:', entry.upcoming);
          } else {
            console.log('[DEBUG] No entry found for monthKey:', monthYearKey, 'Invoice ID:', invoice.id, 'All monthMap keys:', Array.from(monthMap.keys()));
          }
        } else {
          console.log('[DEBUG] Upcoming invoice dueDate OUT OF global range (chartStartDate/chartEndDate). dueDate:', dueDate, 'chartStartDate:', chartStartDate, 'chartEndDate:', chartEndDate, 'Invoice ID:', invoice.id);
        }
      });

      invoices.overdue.forEach(invoice => {
        if (!invoice.due_date) return; // Or consider created date if due_date might be missing for some overdue
        const dueDate = new Date(invoice.due_date * 1000);
        if (dueDate >= chartStartDate && dueDate <= chartEndDate) {
          const monthYearKey = `${dueDate.toLocaleString('default', { month: 'short' })} ${dueDate.getFullYear()}`;
          const entry = monthMap.get(monthYearKey);
          if (entry) {
            entry.overdue += ((invoice.amount_remaining || invoice.amount_due || 0) / 100); // Use amount_remaining or fallback
          }
        }
      });

      monthMap.forEach((values, name) => {
        aggregatedData.push({ name, ...values });
      });
      aggregatedData.sort((a, b) => {
        const dateA = new Date(a.name);
        const dateB = new Date(b.name);
        return dateA.getTime() - dateB.getTime();
      });

    } else if (periodFilter === "Weekly") {
      const weekMap = new Map<string, { paid: number; upcoming: number; overdue: number }>();
      let currentWeekIter = new Date(chartStartDate);
      currentWeekIter.setDate(chartStartDate.getDate() - chartStartDate.getDay());

      while (currentWeekIter <= chartEndDate) { // Iterate up to the adjusted chartEndDate
        const weekEndIter = new Date(currentWeekIter);
        weekEndIter.setDate(currentWeekIter.getDate() + 6);
        // Ensure weekEndIter does not exceed chartEndDate for the last partial week
        const displayWeekEndIter = new Date(Math.min(weekEndIter.getTime(), chartEndDate.getTime()));

        const weekKey = `${currentWeekIter.toLocaleDateString('default', { month: 'short', day: 'numeric' })} - ${displayWeekEndIter.toLocaleDateString('default', { month: 'short', day: 'numeric', year: 'numeric' })}`;
        weekMap.set(weekKey, { paid: 0, upcoming: 0, overdue: 0 });

        relevantInvoices.forEach(invoice => { // Paid invoices
          const invoiceDate = new Date((invoice.created || invoice.status_transitions?.paid_at || invoice.date) * 1000);
          if (invoiceDate >= currentWeekIter && invoiceDate <= weekEndIter && invoiceDate <= chartEndDate) { // Added dueDate <= chartEndDate safety
            const entry = weekMap.get(weekKey);
            if (entry) entry.paid += ((invoice.amount_paid || invoice.total || 0) / 100);
          }
        });

        invoices.upcoming.forEach(invoice => {
          if (!invoice.due_date) {
            console.log('[DEBUG] Skipping upcoming invoice (weekly), no due_date:', invoice.id);
            return;
          }
          const dueDate = new Date(invoice.due_date * 1000);
          console.log('[DEBUG] Processing upcoming invoice (weekly):', invoice.id, 'Due:', dueDate, 'Amount:', invoice.amount_due);

          if (dueDate >= currentWeekIter && dueDate <= weekEndIter && dueDate <= chartEndDate) { // Added dueDate <= chartEndDate safety
            const weekKey = `${currentWeekIter.toLocaleDateString('default', { month: 'short', day: 'numeric' })} - ${displayWeekEndIter.toLocaleDateString('default', { month: 'short', day: 'numeric', year: 'numeric' })}`;
            console.log('[DEBUG] WeekKey for upcoming:', weekKey, 'Invoice ID:', invoice.id);
            const entry = weekMap.get(weekKey);
            if (entry) {
              console.log('[DEBUG] Found entry for weekKey:', weekKey, 'Adding amount:', invoice.amount_due / 100);
              entry.upcoming += (invoice.amount_due / 100);
            } else {
              console.log('[DEBUG] No entry found for weekKey:', weekKey, 'Invoice ID:', invoice.id);
            }
          } else {
            console.log('[DEBUG] Upcoming invoice dueDate out of weekly range (currentWeekIter/weekEndIter): ', dueDate, 'Invoice ID:', invoice.id);
          }
        });
        // TODO: Add similar logic for invoices.overdue

        invoices.overdue.forEach(invoice => {
          if (!invoice.due_date) return;
          const dueDate = new Date(invoice.due_date * 1000);
          if (dueDate >= currentWeekIter && dueDate <= weekEndIter && dueDate <= chartEndDate) {
            const weekKey = `${currentWeekIter.toLocaleDateString('default', { month: 'short', day: 'numeric' })} - ${displayWeekEndIter.toLocaleDateString('default', { month: 'short', day: 'numeric', year: 'numeric' })}`;
            const entry = weekMap.get(weekKey);
            if (entry) {
              entry.overdue += ((invoice.amount_remaining || invoice.amount_due || 0) / 100);
            }
          }
        });

        currentWeekIter.setDate(currentWeekIter.getDate() + 7);
      }
      weekMap.forEach((values, name) => {
        aggregatedData.push({ name, ...values });
      });
      aggregatedData.sort((a, b) => {
        const dateA = new Date(a.name.split(' - ')[0] + ' ' + a.name.split(' - ')[1].slice(-4)); // "Mmm dd YYYY"
        const dateB = new Date(b.name.split(' - ')[0] + ' ' + b.name.split(' - ')[1].slice(-4));
        return dateA.getTime() - dateB.getTime();
      });

    } else if (periodFilter === "Daily") {
      const dayMap = new Map<string, { paid: number; upcoming: number; overdue: number }>();
      let currentDayIter = new Date(chartStartDate);
      while (currentDayIter <= chartEndDate) { // Iterate up to the adjusted chartEndDate
        const dayKey = currentDayIter.toLocaleDateString('default', { month: 'short', day: 'numeric', year: 'numeric' });
        dayMap.set(dayKey, { paid: 0, upcoming: 0, overdue: 0 });
        currentDayIter.setDate(currentDayIter.getDate() + 1);
      }

      relevantInvoices.forEach(invoice => { // Paid invoices
        const invoiceDate = new Date((invoice.created || invoice.status_transitions?.paid_at || invoice.date) * 1000);
        const dayKey = invoiceDate.toLocaleDateString('default', { month: 'short', day: 'numeric', year: 'numeric' });
        const entry = dayMap.get(dayKey);
        if (entry) {
          entry.paid += ((invoice.amount_paid || invoice.total || 0) / 100);
        }
      });

      invoices.upcoming.forEach(invoice => {
        if (!invoice.due_date) {
          console.log('[DEBUG] Skipping upcoming invoice (daily), no due_date:', invoice.id);
          return;
        }
        const dueDate = new Date(invoice.due_date * 1000);
        console.log('[DEBUG] Processing upcoming invoice (daily):', invoice.id, 'Due:', dueDate, 'Amount:', invoice.amount_due);

        const dayKey = dueDate.toLocaleDateString('default', { month: 'short', day: 'numeric', year: 'numeric' });
        console.log('[DEBUG] DayKey for upcoming:', dayKey, 'Invoice ID:', invoice.id);
        const entry = dayMap.get(dayKey);
        if (entry) {
          console.log('[DEBUG] Found entry for dayKey:', dayKey, 'Adding amount:', invoice.amount_due / 100);
          entry.upcoming += (invoice.amount_due / 100);
        } else {
          console.log('[DEBUG] No entry found for dayKey (note: this can be normal if day is outside overall startDate/endDate):', dayKey, 'Invoice ID:', invoice.id);
        }
      });
      // TODO: Add similar logic for invoices.overdue

      invoices.overdue.forEach(invoice => {
        if (!invoice.due_date) return;
        const dueDate = new Date(invoice.due_date * 1000);
        if (dueDate >= chartStartDate && dueDate <= chartEndDate) {
          const dayKey = dueDate.toLocaleDateString('default', { month: 'short', day: 'numeric', year: 'numeric' });
          const entry = dayMap.get(dayKey);
          if (entry) {
            entry.overdue += ((invoice.amount_remaining || invoice.amount_due || 0) / 100);
          }
        }
      });

      dayMap.forEach((values, name) => {
        aggregatedData.push({ name, ...values });
      });
      aggregatedData.sort((a, b) => new Date(a.name).getTime() - new Date(b.name).getTime());
    }

    // If no data for the period, return a placeholder or empty array for the chart
    if (aggregatedData.length === 0) {
      if (periodFilter === "Monthly") {
        let monthIter = new Date(chartStartDate.getFullYear(), chartStartDate.getMonth(), 1);
        while (monthIter <= chartEndDate) {
          aggregatedData.push({ name: `${monthIter.toLocaleString('default', { month: 'short' })} ${monthIter.getFullYear()}`, paid: 0, upcoming: 0, overdue: 0 });
          monthIter.setMonth(monthIter.getMonth() + 1);
        }
      } else if (periodFilter === "Weekly") {
        let weekIter = new Date(chartStartDate);
        weekIter.setDate(chartStartDate.getDate() - chartStartDate.getDay());
        while (weekIter <= chartEndDate) {
          const weekEnd = new Date(weekIter);
          weekEnd.setDate(weekIter.getDate() + 6);
          const displayWeekEnd = new Date(Math.min(weekEnd.getTime(), chartEndDate.getTime()));
          aggregatedData.push({ name: `${weekIter.toLocaleDateString('default', { month: 'short', day: 'numeric' })} - ${displayWeekEnd.toLocaleDateString('default', { month: 'short', day: 'numeric', year: 'numeric' })}`, paid: 0, upcoming: 0, overdue: 0 });
          weekIter.setDate(weekIter.getDate() + 7);
        }
      } else if (periodFilter === "Daily") {
        let dayIter = new Date(chartStartDate);
        while (dayIter <= chartEndDate) {
          aggregatedData.push({ name: dayIter.toLocaleDateString('default', { month: 'short', day: 'numeric', year: 'numeric' }), paid: 0, upcoming: 0, overdue: 0 });
          dayIter.setDate(dayIter.getDate() + 1);
        }
      }
      // Sort placeholder data chronologically as well
      if (periodFilter === "Monthly") aggregatedData.sort((a, b) => new Date(a.name).getTime() - new Date(b.name).getTime());
      else if (periodFilter === "Weekly") aggregatedData.sort((a, b) => new Date(a.name.split(' - ')[0] + ' ' + a.name.split(' - ')[1].slice(-4)).getTime() - new Date(b.name.split(' - ')[0] + ' ' + b.name.split(' - ')[1].slice(-4)).getTime());
      else if (periodFilter === "Daily") aggregatedData.sort((a, b) => new Date(a.name).getTime() - new Date(b.name).getTime());
    }

    return aggregatedData;
  };

  // Create chart data using useMemo to prevent unnecessary recalculations
  const aggregatedChartData = useMemo(() => prepareChartData(), [invoices, timeFilter, periodFilter]); // Add timeFilter and periodFilter to dependencies

  const paidChartData = useMemo(() => aggregatedChartData.map(d => ({ name: d.name, paid: d.paid })), [aggregatedChartData]);
  const upcomingChartData = useMemo(() => aggregatedChartData.map(d => ({ name: d.name, upcoming: d.upcoming })), [aggregatedChartData]);
  const overdueChartData = useMemo(() => aggregatedChartData.map(d => ({ name: d.name, overdue: d.overdue })), [aggregatedChartData]);

  // Calculate Gross Volume for the selected period from chartData
  const currentPeriodGrossVolume = useMemo(() => {
    return aggregatedChartData.reduce((sum, dataPoint) => sum + dataPoint.paid, 0) * 100; // Sum 'paid' from chartData, keep in cents
  }, [aggregatedChartData]);

  // Check for Stripe Connect return URL parameters
  useEffect(() => {
    try {
      const query = new URLSearchParams(window.location.search);
      if (query.get('refresh') === 'true') {
        // Indicate Stripe connect attempt completed and check status
        console.log('Stripe connect attempt completed, refreshing status...');
        
        // Add a small delay to ensure React is stable
        setTimeout(() => {
          try {
            checkStripeStatus();
          } catch (error) {
            console.error('Error in checkStripeStatus:', error);
          }
        }, 100);
      }

      // Check for Stripe connection error
      const error = query.get('error');
      if (error) {
        console.error('Stripe connect error:', error);
        const errorDescription = query.get('error_description') || 'Unknown error';
        setStripeError(`Stripe connection error: ${errorDescription}`);

        // Remove the error from the URL
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.delete('error');
        newUrl.searchParams.delete('error_description');
        window.history.replaceState({}, document.title, newUrl.toString());
      }
    } catch (error) {
      console.error('Error processing URL parameters:', error);
    }
  }, []);

  // Check Stripe connection status on initial load
  useEffect(() => {
    if (userId) {
      checkStripeStatus();
    }
  }, [userId]);

  // Call loadInvoices when stripe is connected
  useEffect(() => {
    if (stripeConnected) {
      loadInvoices();
    }
  }, [stripeConnected]);

  // Refresh invoices when an invoice is created
  useEffect(() => {
    const handleInvoiceCreated = (event: Event) => {
      if (stripeConnected) {
        // Add spinner or loading state here if needed
        setStripeDataLoading(true);
        
        // Immediately scroll to the payments section
        const paymentsSection = document.getElementById('payments-section');
        if (paymentsSection) {
          paymentsSection.scrollIntoView({ behavior: 'smooth' });
        }
        
        // Reduce wait time for better UX
        setTimeout(() => {
          loadInvoices().then(() => {
            // After loading, ensure we're still at the right spot
            setStripeDataLoading(false);
            
            // If this was triggered with the scrollToStripeBoard flag
            const customEvent = event as CustomEvent;
            if (customEvent.detail?.scrollToStripeBoard) {
              // Second scroll to ensure visibility after data loads
              setTimeout(() => {
                const paymentsSection = document.getElementById('payments-section');
                if (paymentsSection) {
                  paymentsSection.scrollIntoView({ behavior: 'smooth' });
                }
              }, 100);
            }
          });
        }, 1000); // Reduced from 2000ms to 1000ms
      }
    };

    window.addEventListener('invoice_created', handleInvoiceCreated);

    return () => {
      window.removeEventListener('invoice_created', handleInvoiceCreated);
    };
  }, [stripeConnected, loadInvoices]);

  return (
    <StripeBoard
      stripeDashboard={stripeDashboard}
      invoices={invoices}
      paidChartData={paidChartData}
      upcomingChartData={upcomingChartData}
      overdueChartData={overdueChartData}
      currentPeriodGrossVolume={currentPeriodGrossVolume}
      recentTransactionsForDisplay={displayablePaidTransactions}
      stripeConnected={stripeConnected}
      connectLoading={connectLoading}
      stripeDataLoading={stripeDataLoading}
      handleGoToPayments={handleGoToPayments}
      handleOpenInvoiceModal={handleOpenInvoiceModal}
      disconnectStripeAccount={disconnectStripeAccount}
      timeFilter={timeFilter}
      setTimeFilter={setTimeFilter}
      periodFilter={periodFilter}
      setPeriodFilter={setPeriodFilter}
      showFilterDropdown={showFilterDropdown}
      setShowFilterDropdown={setShowFilterDropdown}
    />
  );
};

export default StripeBoardController; 