import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { getProjectById } from '../../lib/projectService';
import { getClientById } from '../../lib/clientService';
import { createStripeInvoice, sendInvoiceEmail, getInvoicePaymentLink, getInvoiceStatus } from '../../lib/stripe';
import Button from '../common/Button';
import FormInput from '../common/FormInput';
import { ArrowLeft, Plus, Trash2, Eye, Share, Send, Settings, Download, Copy, X, Paintbrush, Layout, Palette, Save } from 'lucide-react';
import InvoiceDesignSidebar, { DesignSettings } from './InvoiceDesignSidebar';

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  unit_price: number;
  tax_rate: number;
}

interface PaymentPlan {
  id: string;
  amount: number;
  due_date: string;
  status: 'due' | 'upcoming' | 'paid';
  payment_id?: string;
}

interface InvoiceData {
  company_name: string;
  company_phone: string;
  company_email: string;
  bill_to_name: string;
  bill_to_email: string;
  bill_to_address: string;
  invoice_number: string;
  purchase_order: string;
  date_issued: string;
  next_payment_due: string;
  items: InvoiceItem[];
  payment_plans: PaymentPlan[];
  subtotal: number;
  tax_total: number;
  discount: number;
  total: number;
  notes: string;
  terms: string;
}

const DEFAULT_DESIGN_SETTINGS: DesignSettings = {
  theme: 'light',
  template: 'default',
  primaryColor: '#2563eb',
  secondaryColor: '#64748b',
  fontFamily: 'Inter',
  logoPosition: 'left',
  showBorder: true,
  borderStyle: 'solid',
  borderColor: '#e2e8f0',
  backgroundImage: '',
  invoiceWidth: 700,
  customCSS: ''
};

const THEME_OPTIONS = [
  { value: 'light', label: 'Light', preview: 'bg-white' },
  { value: 'dark', label: 'Dark', preview: 'bg-gray-900' },
  { value: 'modern', label: 'Modern', preview: 'bg-gradient-to-br from-blue-50 to-indigo-50' },
  { value: 'classic', label: 'Classic', preview: 'bg-amber-50' }
];

const TEMPLATE_OPTIONS = [
  { value: 'default', label: 'Default', preview: 'border border-gray-200' },
  { value: 'minimal', label: 'Minimal', preview: 'border-0' },
  { value: 'professional', label: 'Professional', preview: 'border-l-4 border-blue-500' },
  { value: 'creative', label: 'Creative', preview: 'border-2 border-dashed border-purple-500' }
];

const FONT_OPTIONS = [
  { value: 'Inter', label: 'Inter' },
  { value: 'Roboto', label: 'Roboto' },
  { value: 'Open Sans', label: 'Open Sans' },
  { value: 'Montserrat', label: 'Montserrat' }
];

interface EnhancedInvoiceFlowProps {
  projectId?: string;
  clientId?: string;
  onClose?: () => void;
  onInvoiceCreated?: (invoiceId: string) => void;
}

const EnhancedInvoiceFlow: React.FC<EnhancedInvoiceFlowProps> = ({
  projectId,
  clientId,
  onClose,
  onInvoiceCreated
}) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [previewTheme, setPreviewTheme] = useState<'light' | 'dark'>('light');
  const [sendingInvoice, setSendingInvoice] = useState(false);
  const [sendingError, setSendingError] = useState<string | null>(null);
  const [showSendModal, setShowSendModal] = useState(false);
  const [sendMethod, setSendMethod] = useState<'email' | 'link'>('email');
  const [additionalRecipients, setAdditionalRecipients] = useState<string>('');
  const [customMessage, setCustomMessage] = useState<string>('');
  const [paymentLink, setPaymentLink] = useState<string | null>(null);
  const [invoiceStatus, setInvoiceStatus] = useState<any>(null);
  const [designSettings, setDesignSettings] = useState<DesignSettings>(() => {
    const saved = localStorage.getItem('invoiceDesignSettings');
    return saved ? { ...DEFAULT_DESIGN_SETTINGS, ...JSON.parse(saved) } : DEFAULT_DESIGN_SETTINGS;
  });
  const [showDesignSidebar, setShowDesignSidebar] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  
  const [invoiceData, setInvoiceData] = useState<InvoiceData>({
    company_name: '',
    company_phone: '',
    company_email: '',
    bill_to_name: '',
    bill_to_email: '',
    bill_to_address: '',
    invoice_number: `INV-${Date.now()}`,
    purchase_order: '',
    date_issued: new Date().toISOString().split('T')[0],
    next_payment_due: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    items: [
      {
        id: crypto.randomUUID(),
        description: '',
        quantity: 1,
        unit: 'Service',
        unit_price: 0,
        tax_rate: 0
      }
    ],
    payment_plans: [
      {
        id: crypto.randomUUID(),
        amount: 0,
        due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        status: 'due'
      }
    ],
    subtotal: 0,
    tax_total: 0,
    discount: 0,
    total: 0,
    notes: '',
    terms: ''
  });

  useEffect(() => {
    loadInitialData();
    calculateTotals();
  }, [projectId, clientId]);

  useEffect(() => {
    calculateTotals();
  }, [invoiceData.items, invoiceData.discount]);

  const loadInitialData = async () => {
    try {
      setIsLoading(true);
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profile) {
        setInvoiceData(prev => ({
          ...prev,
          company_name: profile.full_name || 'Your Company',
          company_email: user.email || '',
          company_phone: profile.phone || ''
        }));
      }

      if (projectId) {
        const { data: project } = await getProjectById(projectId);
        if (project && project.client_name) {
          setInvoiceData(prev => ({
            ...prev,
            bill_to_name: project.client_name || ''
          }));
        }
      }

      if (clientId) {
        const { data: client } = await getClientById(clientId);
        if (client) {
          setInvoiceData(prev => ({
            ...prev,
            bill_to_name: client.full_name || '',
            bill_to_email: client.email || '',
            bill_to_address: client.mailing_address || ''
          }));
        }
      }
    } catch (error) {
      console.error('Error loading initial data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const calculateTotals = () => {
    const subtotal = invoiceData.items.reduce((sum, item) => {
      return sum + (item.quantity * item.unit_price);
    }, 0);

    const tax_total = invoiceData.items.reduce((sum, item) => {
      const itemTotal = item.quantity * item.unit_price;
      return sum + (itemTotal * (item.tax_rate / 100));
    }, 0);

    const total = subtotal + tax_total - invoiceData.discount;

    setInvoiceData(prev => ({
      ...prev,
      subtotal,
      tax_total,
      total
    }));
  };

  const updateInvoiceData = (field: keyof InvoiceData, value: any) => {
    setInvoiceData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addInvoiceItem = () => {
    const newItem: InvoiceItem = {
      id: crypto.randomUUID(),
      description: '',
      quantity: 1,
      unit: 'Service',
      unit_price: 0,
      tax_rate: 0
    };
    
    setInvoiceData(prev => ({
      ...prev,
      items: [...prev.items, newItem]
    }));
  };

  const updateInvoiceItem = (id: string, field: keyof InvoiceItem, value: any) => {
    setInvoiceData(prev => ({
      ...prev,
      items: prev.items.map(item => 
        item.id === id ? { ...item, [field]: value } : item
      )
    }));
  };

  const removeInvoiceItem = (id: string) => {
    setInvoiceData(prev => ({
      ...prev,
      items: prev.items.filter(item => item.id !== id)
    }));
  };

  const addPaymentPlan = () => {
    const newPlan: PaymentPlan = {
      id: crypto.randomUUID(),
      amount: 0,
      due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: 'upcoming'
    };
    
    setInvoiceData(prev => ({
      ...prev,
      payment_plans: [...prev.payment_plans, newPlan]
    }));
  };

  const updatePaymentPlan = (id: string, field: keyof PaymentPlan, value: any) => {
    setInvoiceData(prev => ({
      ...prev,
      payment_plans: prev.payment_plans.map(plan => 
        plan.id === id ? { ...plan, [field]: value } : plan
      )
    }));
  };

  const removePaymentPlan = (id: string) => {
    setInvoiceData(prev => ({
      ...prev,
      payment_plans: prev.payment_plans.filter(plan => plan.id !== id)
    }));
  };

  const handleSaveAndContinue = async () => {
    if (currentPage === 1) {
      setCurrentPage(2);
    } else {
      await handleCreateInvoice();
    }
  };

  const handleCreateInvoice = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const response = await fetch(`${supabaseUrl}/functions/v1/create-enhanced-invoice`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          customer: {
            name: invoiceData.bill_to_name,
            email: invoiceData.bill_to_email,
            address: invoiceData.bill_to_address
          },
          items: invoiceData.items.map(item => ({
            description: item.description,
            unit_amount: item.unit_price,
            quantity: item.quantity,
            tax_rate: item.tax_rate
          })),
          metadata: {
            project_id: projectId || '',
            client_id: clientId || '',
            invoice_id: invoiceData.invoice_number
          },
          notes: invoiceData.notes,
          terms: invoiceData.terms,
          due_date: Math.floor(new Date(invoiceData.next_payment_due).getTime() / 1000)
        })
      });

      if (!response.ok) {
        throw new Error('Failed to create invoice');
      }

      const result = await response.json();
      
      if (onInvoiceCreated) {
        onInvoiceCreated(result.invoice_id);
      }

      navigate('/dashboard?invoice_created=true');
    } catch (error) {
      console.error('Error creating invoice:', error);
      setError(error instanceof Error ? error.message : 'Failed to create invoice');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    } else if (onClose) {
      onClose();
    } else {
      navigate('/dashboard');
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const updateDesignSetting = (key: keyof DesignSettings, value: any) => {
    setDesignSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSaveDesign = () => {
    localStorage.setItem('invoiceDesignSettings', JSON.stringify(designSettings));
    setSaveMessage('Design settings saved!');
    setTimeout(() => setSaveMessage(''), 2000);
  };

  const getThemeStyles = () => {
    switch (designSettings.theme) {
      case 'dark':
        return 'bg-gray-900 text-white';
      case 'modern':
        return 'bg-gradient-to-br from-blue-50 to-indigo-50 text-gray-800';
      case 'classic':
        return 'bg-amber-50 text-gray-800';
      default:
        return 'bg-white text-gray-800';
    }
  };

  const getTemplateStyles = () => {
    switch (designSettings.template) {
      case 'minimal':
        return 'border-0';
      case 'professional':
        return 'border-l-4 border-blue-500';
      case 'creative':
        return 'border-2 border-dashed border-purple-500';
      default:
        return 'border border-gray-200';
    }
  };

  const renderPreview = () => {
    const themeStyles = getThemeStyles();
    const templateStyles = getTemplateStyles();
    const borderStyles = designSettings.showBorder
      ? `border ${designSettings.borderStyle}`
      : '';
    const borderColor = designSettings.showBorder ? designSettings.borderColor : 'transparent';
    return (
      <div
        className={`p-8 rounded-lg mx-auto ${themeStyles} ${templateStyles} ${borderStyles}`}
        style={{
          fontFamily: designSettings.fontFamily,
          borderColor: borderColor,
          color: designSettings.theme === 'dark' ? '#fff' : undefined,
          backgroundImage: designSettings.backgroundImage ? `url(${designSettings.backgroundImage})` : undefined,
          backgroundSize: 'cover',
          maxWidth: designSettings.invoiceWidth,
          width: '100%',
        }}
      >
        <style>{designSettings.customCSS}</style>
        {/* Company Info */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-2">{invoiceData.company_name}</h1>
          <p>{invoiceData.company_phone}</p>
          <p>{invoiceData.company_email}</p>
        </div>

        {/* Invoice Details */}
        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <h2 className="text-lg font-semibold mb-4">Bill To</h2>
            <p className="font-medium">{invoiceData.bill_to_name}</p>
            <p>{invoiceData.bill_to_email}</p>
            <p className="whitespace-pre-line">{invoiceData.bill_to_address}</p>
          </div>
          <div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Invoice #</p>
                <p className="font-medium">{invoiceData.invoice_number}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Date Issued</p>
                <p className="font-medium">{invoiceData.date_issued}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Due Date</p>
                <p className="font-medium">{invoiceData.next_payment_due}</p>
              </div>
              {invoiceData.purchase_order && (
                <div>
                  <p className="text-sm text-gray-500">PO #</p>
                  <p className="font-medium">{invoiceData.purchase_order}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="mb-8">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">Description</th>
                <th className="text-right py-2">Qty</th>
                <th className="text-right py-2">Unit Price</th>
                <th className="text-right py-2">Tax</th>
                <th className="text-right py-2">Total</th>
              </tr>
            </thead>
            <tbody>
              {invoiceData.items.map((item) => (
                <tr key={item.id} className="border-b">
                  <td className="py-2">{item.description}</td>
                  <td className="text-right py-2">{item.quantity}</td>
                  <td className="text-right py-2">{formatCurrency(item.unit_price)}</td>
                  <td className="text-right py-2">{item.tax_rate}%</td>
                  <td className="text-right py-2">
                    {formatCurrency(item.quantity * item.unit_price * (1 + item.tax_rate / 100))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="max-w-md ml-auto space-y-2">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatCurrency(invoiceData.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Tax</span>
            <span>{formatCurrency(invoiceData.tax_total)}</span>
          </div>
          {invoiceData.discount > 0 && (
            <div className="flex justify-between text-red-600">
              <span>Discount</span>
              <span>-{formatCurrency(invoiceData.discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-lg font-bold pt-2 border-t">
            <span>Total</span>
            <span>{formatCurrency(invoiceData.total)}</span>
          </div>
        </div>

        {/* Notes & Terms */}
        {(invoiceData.notes || invoiceData.terms) && (
          <div className="mt-8 grid grid-cols-2 gap-8">
            {invoiceData.notes && (
              <div>
                <h3 className="font-semibold mb-2">Notes</h3>
                <p className="whitespace-pre-line">{invoiceData.notes}</p>
              </div>
            )}
            {invoiceData.terms && (
              <div>
                <h3 className="font-semibold mb-2">Terms & Conditions</h3>
                <p className="whitespace-pre-line">{invoiceData.terms}</p>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderPage1 = () => (
    <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-gray-200">
        <div className="flex items-center space-x-4">
          <button
            onClick={handleBack}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Invoice</h1>
            <p className="text-sm text-gray-500">DRAFT • Last saved 10 hours ago by you</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <span className="text-sm text-gray-500">PAGE 1 OF 2</span>
          {renderHeaderButtons()}
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        <div className="mb-6">
          <p className="text-gray-600 text-sm mb-6">
            Please go over the services and payment schedule—don't hesitate if you have any questions.
          </p>
        </div>

        {/* Company Info */}
        <div className="mb-8 p-4 bg-gray-50 rounded-lg">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormInput
              name="company_name"
              label="Company Name"
              value={invoiceData.company_name}
              onChange={(e) => updateInvoiceData('company_name', e.target.value)}
              placeholder="Your Company Name"
            />
            <FormInput
              name="company_phone"
              label="Phone"
              value={invoiceData.company_phone}
              onChange={(e) => updateInvoiceData('company_phone', e.target.value)}
              placeholder="(555) 123-4567"
            />
            <FormInput
              name="company_email"
              label="Email"
              value={invoiceData.company_email}
              onChange={(e) => updateInvoiceData('company_email', e.target.value)}
              placeholder="hello@company.com"
            />
          </div>
        </div>

        {/* Invoice Header */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Invoice</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Bill To */}
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-3">Bill to</h3>
              <div className="space-y-3">
                <FormInput
                  name="bill_to_name"
                  label="Name"
                  value={invoiceData.bill_to_name}
                  onChange={(e) => updateInvoiceData('bill_to_name', e.target.value)}
                  placeholder="Enter name and contact details"
                />
                <FormInput
                  name="bill_to_email"
                  label="Email"
                  value={invoiceData.bill_to_email}
                  onChange={(e) => updateInvoiceData('bill_to_email', e.target.value)}
                  placeholder="Email address"
                />
                <textarea
                  value={invoiceData.bill_to_address}
                  onChange={(e) => updateInvoiceData('bill_to_address', e.target.value)}
                  placeholder="Address"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  rows={3}
                />
              </div>
            </div>

            {/* Invoice Details */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Invoice #</label>
                  <FormInput
                    name="invoice_number"
                    label="Invoice #"
                    value={invoiceData.invoice_number}
                    onChange={(e) => updateInvoiceData('invoice_number', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Purchase order #</label>
                  <FormInput
                    name="purchase_order"
                    label="Purchase order #"
                    value={invoiceData.purchase_order}
                    onChange={(e) => updateInvoiceData('purchase_order', e.target.value)}
                    placeholder="Enter PO#"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date issued</label>
                  <FormInput
                    name="date_issued"
                    label="Date issued"
                    type="date"
                    value={invoiceData.date_issued}
                    onChange={(e) => updateInvoiceData('date_issued', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Next payment due</label>
                  <FormInput
                    name="next_payment_due"
                    label="Next payment due"
                    type="date"
                    value={invoiceData.next_payment_due}
                    onChange={(e) => updateInvoiceData('next_payment_due', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Service Info */}
        <div className="mb-8">
          <h3 className="text-lg font-medium text-gray-900 mb-4">SERVICE INFO</h3>
          
          {/* Table Header */}
          <div className="bg-gray-50 p-3 rounded-t-lg border border-gray-200">
            <div className="grid grid-cols-12 gap-3 text-xs font-medium text-gray-500 uppercase tracking-wide">
              <div className="col-span-4">Service</div>
              <div className="col-span-1">QTY</div>
              <div className="col-span-2">UNIT</div>
              <div className="col-span-2">UNIT PRICE</div>
              <div className="col-span-1">TAX</div>
              <div className="col-span-2">TOTAL</div>
            </div>
          </div>

          {/* Table Rows */}
          <div className="border-l border-r border-gray-200">
            {invoiceData.items.map((item, index) => (
              <div key={item.id} className="p-3 border-b border-gray-200">
                <div className="grid grid-cols-12 gap-3 items-center">
                  <div className="col-span-4">
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateInvoiceItem(item.id, 'description', e.target.value)}
                      placeholder="Service description"
                      className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    />
                  </div>
                  <div className="col-span-1">
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => updateInvoiceItem(item.id, 'quantity', parseInt(e.target.value) || 0)}
                      className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-center"
                      min="1"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="text"
                      value={item.unit}
                      onChange={(e) => updateInvoiceItem(item.id, 'unit', e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      value={item.unit_price}
                      onChange={(e) => updateInvoiceItem(item.id, 'unit_price', parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                      step="0.01"
                    />
                  </div>
                  <div className="col-span-1">
                    <input
                      type="number"
                      value={item.tax_rate}
                      onChange={(e) => updateInvoiceItem(item.id, 'tax_rate', parseFloat(e.target.value) || 0)}
                      placeholder="0"
                      className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-center"
                      step="0.1"
                      max="100"
                    />
                  </div>
                  <div className="col-span-1 text-right">
                    <span className="font-medium">
                      {formatCurrency(item.quantity * item.unit_price * (1 + item.tax_rate / 100))}
                    </span>
                  </div>
                  <div className="col-span-1 flex justify-end">
                    {invoiceData.items.length > 1 && (
                      <button
                        onClick={() => removeInvoiceItem(item.id)}
                        className="p-1 text-red-500 hover:text-red-700 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Add New Service Button */}
          <div className="border-l border-r border-b border-gray-200 rounded-b-lg">
            <button
              onClick={addInvoiceItem}
              className="w-full p-4 text-blue-600 hover:text-blue-700 hover:bg-blue-50 transition-colors flex items-center justify-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span className="text-sm font-medium">Add a new service</span>
            </button>
          </div>
        </div>

        {/* Totals */}
        <div className="mb-8">
          <div className="max-w-md ml-auto space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Subtotal</span>
              <span className="font-medium">{formatCurrency(invoiceData.subtotal)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Tax</span>
              <span className="font-medium">{formatCurrency(invoiceData.tax_total)}</span>
            </div>
            <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
              + Add discount
            </button>
            <div className="border-t border-gray-200 pt-3">
              <div className="flex justify-between items-center">
                <span className="text-lg font-semibold">Total (USD)</span>
                <span className="text-lg font-bold">{formatCurrency(invoiceData.total)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-between items-center pt-6 border-t border-gray-200">
          <button
            onClick={handleBack}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            ← Back
          </button>
          
          <button
            onClick={handleSaveAndContinue}
            disabled={isLoading}
            className="px-6 py-2 bg-cyan-400 hover:bg-cyan-500 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Loading...' : 'NEXT'}
          </button>
        </div>
      </div>
    </div>
  );

  const renderPage2 = () => (
    <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-gray-200">
        <div className="flex items-center space-x-4">
          <button
            onClick={handleBack}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Invoice</h1>
            <p className="text-sm text-gray-500">DRAFT • Last saved 10 hours ago by you</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <span className="text-sm text-gray-500">PAGE 2 OF 2</span>
          {renderHeaderButtons()}
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {/* Payment Plan */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">PAYMENT PLAN</h3>
            <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
              Preview
            </button>
          </div>

          <div className="flex space-x-4 mb-6">
            <button className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg font-medium">
              Present plan
            </button>
            <button className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors">
              Client selects plan
            </button>
          </div>

          {/* Payment Schedule Table */}
          <div className="border border-gray-200 rounded-lg">
            <div className="bg-gray-50 p-3 rounded-t-lg">
              <div className="grid grid-cols-12 gap-3 text-xs font-medium text-gray-500 uppercase tracking-wide">
                <div className="col-span-2">AMOUNT</div>
                <div className="col-span-2">DUE DATE</div>
                <div className="col-span-3">PAYMENT DATE</div>
                <div className="col-span-2">PAYMENT ID</div>
                <div className="col-span-2">STATUS</div>
                <div className="col-span-1"></div>
              </div>
            </div>

            <div className="divide-y divide-gray-200">
              {invoiceData.payment_plans.map((plan, index) => (
                <div key={plan.id} className="p-3">
                  <div className="grid grid-cols-12 gap-3 items-center">
                    <div className="col-span-2">
                      <input
                        type="number"
                        value={plan.amount}
                        onChange={(e) => updatePaymentPlan(plan.id, 'amount', parseFloat(e.target.value) || 0)}
                        placeholder="$0"
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        step="0.01"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="date"
                        value={plan.due_date}
                        onChange={(e) => updatePaymentPlan(plan.id, 'due_date', e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                      />
                    </div>
                    <div className="col-span-3">
                      {plan.status === 'paid' ? (
                        <span className="text-sm text-gray-600">Paid on {plan.due_date}</span>
                      ) : (
                        <span className="text-sm text-gray-400">
                          {plan.status === 'due' ? 'Due' : '1 month after invoice (TBD)'}
                        </span>
                      )}
                    </div>
                    <div className="col-span-2">
                      <span className="text-sm text-gray-400">
                        {plan.payment_id || (plan.status === 'due' ? '• Due' : '• Upcoming')}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                        plan.status === 'paid' 
                          ? 'bg-green-100 text-green-800'
                          : plan.status === 'due'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {plan.status === 'due' ? 'Due' : plan.status === 'paid' ? 'Paid' : 'Upcoming'}
                      </span>
                    </div>
                    <div className="col-span-1 flex justify-end">
                      {invoiceData.payment_plans.length > 1 && (
                        <button
                          onClick={() => removePaymentPlan(plan.id)}
                          className="p-1 text-red-500 hover:text-red-700 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-gray-200">
              <button
                onClick={addPaymentPlan}
                className="w-full p-4 text-blue-600 hover:text-blue-700 hover:bg-blue-50 transition-colors flex items-center justify-center space-x-2"
              >
                <Plus className="w-4 h-4" />
                <span className="text-sm font-medium">Add a payment</span>
              </button>
            </div>
          </div>
        </div>

        {/* Notes and Terms */}
        <div className="mb-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
            <textarea
              value={invoiceData.notes}
              onChange={(e) => updateInvoiceData('notes', e.target.value)}
              placeholder="Additional notes for the client..."
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              rows={4}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Terms & Conditions</label>
            <textarea
              value={invoiceData.terms}
              onChange={(e) => updateInvoiceData('terms', e.target.value)}
              placeholder="Payment terms and conditions..."
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              rows={4}
            />
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-between items-center pt-6 border-t border-gray-200">
          <button
            onClick={() => setCurrentPage(1)}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            ← Back
          </button>
          
          <div className="flex space-x-3">
            <button
              onClick={() => handleCreateInvoice()}
              disabled={isLoading}
              className="px-6 py-2 border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              Save Draft
            </button>
            <button
              onClick={handleSendInvoice}
              disabled={isLoading}
              className="px-6 py-2 bg-cyan-400 hover:bg-cyan-500 text-white font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center space-x-2"
            >
              <Send className="w-4 h-4" />
              <span>{isLoading ? 'Creating...' : 'Send Invoice'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderHeaderButtons = () => (
    <div className="flex items-center space-x-2">
      <button
        onClick={() => setShowDesignSidebar(!showDesignSidebar)}
        className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        title="Design Settings"
      >
        <Paintbrush className="w-5 h-5" />
      </button>
      <button
        onClick={() => setShowPreview(!showPreview)}
        className={`p-2 ${showPreview ? 'bg-blue-100' : ''} text-gray-600 hover:bg-gray-100 rounded-lg transition-colors`}
        title="Preview Invoice"
      >
        <Eye className="w-5 h-5" />
      </button>
      <button
        onClick={handleSaveDesign}
        className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        title="Save Design"
      >
        <Save className="w-5 h-5" />
      </button>
      <button
        onClick={handleCreateInvoice}
        className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        title="Create Invoice"
      >
        <Send className="w-5 h-5" />
      </button>
      <button
        onClick={onClose}
        className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        title="Close"
      >
        <X className="w-5 h-5" />
      </button>
    </div>
  );

  const handleSendInvoice = async () => {
    try {
      setSendingInvoice(true);
      setSendingError(null);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const response = await fetch(`${supabaseUrl}/functions/v1/create-enhanced-invoice`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          customer: {
            name: invoiceData.bill_to_name,
            email: invoiceData.bill_to_email,
            address: invoiceData.bill_to_address
          },
          items: invoiceData.items.map(item => ({
            description: item.description,
            unit_amount: item.unit_price,
            quantity: item.quantity,
            tax_rate: item.tax_rate
          })),
          metadata: {
            project_id: projectId || '',
            client_id: clientId || '',
            invoice_id: invoiceData.invoice_number
          },
          notes: invoiceData.notes,
          terms: invoiceData.terms,
          due_date: Math.floor(new Date(invoiceData.next_payment_due).getTime() / 1000)
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create invoice');
      }

      const result = await response.json();

      if (sendMethod === 'email') {
        const emailResponse = await fetch(`${supabaseUrl}/functions/v1/send-invoice-email`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            invoiceId: result.invoice_id,
            recipients: [
              invoiceData.bill_to_email,
              ...additionalRecipients.split(',').map(email => email.trim()).filter(Boolean)
            ],
            message: customMessage
          })
        });

        if (!emailResponse.ok) {
          const errorData = await emailResponse.json();
          throw new Error(errorData.error || 'Failed to send invoice email');
        }
      }

      // Update local state
      setInvoiceData(prev => ({
        ...prev,
        status: 'sent',
        sent_at: new Date().toISOString()
      }));

      // Navigate to dashboard
      navigate('/dashboard');
    } catch (error) {
      console.error('Error sending invoice:', error);
      setSendingError(error instanceof Error ? error.message : 'Failed to send invoice');
    } finally {
      setSendingInvoice(false);
    }
  };

  const renderSendModal = () => {
    if (!showSendModal) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg w-full max-w-lg">
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">Send Invoice</h2>
              <button
                onClick={() => setShowSendModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Send Method
                </label>
                <div className="flex space-x-4">
                  <button
                    onClick={() => setSendMethod('email')}
                    className={`flex-1 px-4 py-2 rounded-lg border ${
                      sendMethod === 'email'
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    Email
                  </button>
                  <button
                    onClick={() => setSendMethod('link')}
                    className={`flex-1 px-4 py-2 rounded-lg border ${
                      sendMethod === 'link'
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    Share Link
                  </button>
                </div>
              </div>

              {sendMethod === 'email' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Additional Recipients
                    </label>
                    <input
                      type="text"
                      value={additionalRecipients}
                      onChange={(e) => setAdditionalRecipients(e.target.value)}
                      placeholder="Enter email addresses separated by commas"
                      className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Custom Message
                    </label>
                    <textarea
                      value={customMessage}
                      onChange={(e) => setCustomMessage(e.target.value)}
                      placeholder="Add a custom message to your invoice email..."
                      rows={4}
                      className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    />
                  </div>
                </>
              )}

              {sendingError && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-700 text-sm">{sendingError}</p>
                </div>
              )}

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowSendModal(false)}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSendInvoice}
                  disabled={sendingInvoice}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center space-x-2"
                >
                  {sendingInvoice ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Send Invoice</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderDesignSidebar = () => {
    if (!showDesignSidebar) return null;

    return (
      <InvoiceDesignSidebar
        isOpen={showDesignSidebar}
        onClose={() => setShowDesignSidebar(false)}
        designSettings={designSettings}
        onUpdateSetting={updateDesignSetting}
        extraControls
      />
    );
  };

  if (isLoading && !invoiceData.company_name) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading invoice data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-gray-50">
      {currentPage === 1 ? renderPage1() : renderPage2()}
      {showPreview && renderPreview()}
      {renderSendModal()}
      {renderDesignSidebar()}
      {saveMessage && (
        <div className="fixed top-4 right-4 bg-green-100 text-green-800 px-4 py-2 rounded shadow">{saveMessage}</div>
      )}
    </div>
  );
};

export default EnhancedInvoiceFlow; 