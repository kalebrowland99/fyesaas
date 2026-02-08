import React, { useState } from 'react';
import Spinner from '../common/Spinner';

interface CheckoutFormProps {
  onCompleted?: () => void;
  onCanceled?: () => void;
}

export const CheckoutForm: React.FC<CheckoutFormProps> = ({
  onCompleted,
  onCanceled
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    setLoading(true);
    
    try {
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      if (onCompleted) {
        onCompleted();
      }
    } catch (error) {
      console.error('Payment error:', error);
      setError("An error occurred during checkout. Please try again.");
      
      if (onCanceled) {
        onCanceled();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="text-red-500 text-sm">{error}</div>}
      <button
        type="submit"
        className="w-full py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition"
        disabled={loading}
      >
        {loading ? (
          <span className="flex items-center justify-center">
            <Spinner size="h-4 w-4" />
            <span className="ml-2">Processing...</span>
          </span>
        ) : (
          'Upgrade Now'
        )}
      </button>
    </form>
  );
};
