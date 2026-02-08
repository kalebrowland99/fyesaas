import React from "react";
// import { IconAlertTriangle } from "@tabler/icons-react";

import { TriangleAlert } from 'lucide-react';


interface StripeBlockedWarningProps {
  onClose: () => void;
}

const StripeBlockedWarning: React.FC<StripeBlockedWarningProps> = ({
  onClose,
}) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
        <div className="flex items-start mb-4">
          <div className="flex-shrink-0">
            <TriangleAlert className="h-6 w-6 text-yellow-500" />
          </div>
          <div className="ml-3">
            <h3 className="text-lg font-medium text-gray-900">
              Payment Resources Blocked
            </h3>
            <div className="mt-2">
              <p className="text-sm text-gray-500">
                It appears that Stripe payment resources are being blocked by
                your browser. This is likely due to an ad blocker or security
                extension.
              </p>
              <ul className="mt-3 list-disc list-inside text-sm text-gray-500 space-y-1">
                <li>Disable your ad blocker for this site</li>
                <li>Allow resources from r.stripe.com</li>
                <li>Refresh the page</li>
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-5 flex justify-end space-x-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex justify-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Dismiss
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex justify-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Refresh Page
          </button>
        </div>
      </div>
    </div>
  );
};

export default StripeBlockedWarning;
