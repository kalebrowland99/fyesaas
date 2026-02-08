import React from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import EnhancedInvoiceFlow from '../components/invoices/EnhancedInvoiceFlow';

const InvoiceFlowPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const projectId = searchParams.get('projectId') || undefined;
  const clientId = searchParams.get('clientId') || undefined;

  const handleClose = () => {
    navigate('/dashboard');
  };

  const handleInvoiceCreated = (invoiceId: string) => {
    navigate(`/dashboard?invoice_created=true&invoice_id=${invoiceId}`);
  };

  return (
    <EnhancedInvoiceFlow
      projectId={projectId}
      clientId={clientId}
      onClose={handleClose}
      onInvoiceCreated={handleInvoiceCreated}
    />
  );
};

export default InvoiceFlowPage; 