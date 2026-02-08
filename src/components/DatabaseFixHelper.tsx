import React, { useState } from 'react';
import { fixClientsTable } from '../lib/clientService';
import Spinner from './common/Spinner';

interface DatabaseFixHelperProps {
  onFixComplete?: () => void;
}

const DatabaseFixHelper: React.FC<DatabaseFixHelperProps> = ({ onFixComplete }) => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleFixClientsTable = async () => {
    setLoading(true);
    try {
      const result = await fixClientsTable();
      setResult(result);
      
      if (result.success && onFixComplete) {
        onFixComplete();
      }
    } catch (error: any) {
      setResult({
        success: false,
        message: `Error: ${error.message}`
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg p-4 mb-4 border border-gray-200">
      <h2 className="text-lg font-medium mb-2">Database Utilities</h2>
      
      <div className="mb-2">
        <p className="text-sm text-gray-600 mb-2">
          If you're experiencing issues with the clients table, you can try to fix it using the button below.
        </p>
        <button
          onClick={handleFixClientsTable}
          disabled={loading}
          className="px-4 py-2 text-white bg-blue-600 rounded-md hover:bg-blue-700 flex items-center"
        >
          {loading ? (
            <>
              <Spinner size="h-4 w-4" />
              <span className="ml-2">Running...</span>
            </>
          ) : (
            'Fix Clients Table'
          )}
        </button>
      </div>
      
      {result && (
        <div className={`mt-4 p-3 rounded-md ${result.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          {result.message}
        </div>
      )}
    </div>
  );
};

export default DatabaseFixHelper; 