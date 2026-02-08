import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import { BugIcon, Mic, HelpCircle } from 'lucide-react';
import { submitBugReport } from '../../lib/bugReportService';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type FeedbackType = 'bug' | 'suggestion' | 'question' | null;

const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  const [feedbackType, setFeedbackType] = useState<FeedbackType>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  
  // Reset state when modal is opened or closed
  useEffect(() => {
    if (!isOpen) {
      // Small delay to avoid visual glitches when closing
      const timeout = setTimeout(() => {
        setFeedbackType(null);
        setMessage('');
        setError(null);
        setSuccess(false);
      }, 300);
      return () => clearTimeout(timeout);
    }
  }, [isOpen]);

  const handleSelectType = (type: FeedbackType) => {
    setFeedbackType(type);
    setError(null);
  };

  const handleBack = () => {
    setFeedbackType(null);
    setMessage('');
    setError(null);
    setSuccess(false);
  };

  const handleCloseModal = () => {
    onClose();
    // Reset state after closing
    setTimeout(() => {
      setFeedbackType(null);
      setMessage('');
      setError(null);
      setSuccess(false);
    }, 300);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!message.trim()) {
      setError('Please enter a message');
      return;
    }

    if (!feedbackType) {
      setError('Please select a feedback type');
      return;
    }

    setSending(true);
    setError(null);

    let subject = '';
    switch (feedbackType) {
      case 'bug':
        subject = 'Bug Report';
        break;
      case 'suggestion':
        subject = 'Feature Suggestion';
        break;
      case 'question':
        subject = 'Support Question';
        break;
    }

    try {
      const result = await submitBugReport({
        feedback_type: feedbackType,
        subject,
        message: message.trim()
      });

      if (result.success) {
        setSuccess(true);
        setMessage('');
      } else {
        setError(result.error || 'Failed to submit feedback');
      }
    } catch (error) {
      setError('An unexpected error occurred');
      console.error('Error submitting feedback:', error);
    } finally {
      setSending(false);
    }
  };

  // Initial options screen
  const renderOptions = () => (
    <div className="flex flex-col space-y-4">
      <button 
        onClick={() => handleSelectType('bug')}
        className="flex items-center p-4 text-left hover:bg-gray-50 rounded-md transition-colors"
      >
        <div className="mr-4 text-gray-700">
          <BugIcon className="h-8 w-8" />
        </div>
        <span className="text-xl text-gray-700">Report a bug</span>
      </button>
      
      <div className="border-t border-gray-200"></div>
      
      <button 
        onClick={() => handleSelectType('suggestion')}
        className="flex items-center p-4 text-left hover:bg-gray-50 rounded-md transition-colors"
      >
        <div className="mr-4 text-gray-700">
          <Mic className="h-8 w-8" />
        </div>
        <span className="text-xl text-gray-700">Suggest an improvement</span>
      </button>
      
      <div className="border-t border-gray-200"></div>
      
      <button 
        onClick={() => handleSelectType('question')}
        className="flex items-center p-4 text-left hover:bg-gray-50 rounded-md transition-colors"
      >
        <div className="mr-4 text-gray-700">
          <HelpCircle className="h-8 w-8" />
        </div>
        <span className="text-xl text-gray-700">Ask a question</span>
      </button>
    </div>
  );

  // Form for submitting feedback
  const renderForm = () => {
    let title = '';
    let icon = null;
    
    switch (feedbackType) {
      case 'bug':
        title = 'Report a bug';
        icon = <BugIcon className="h-8 w-8" />;
        break;
      case 'suggestion':
        title = 'Suggest an improvement';
        icon = <Mic className="h-8 w-8" />;
        break;
      case 'question':
        title = 'Ask a question';
        icon = <HelpCircle className="h-8 w-8" />;
        break;
    }

    if (success) {
      return (
        <div className="flex flex-col items-center py-8">
          <div className="text-green-500 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="text-xl font-medium text-gray-900 mb-2">Thank you for your feedback!</h3>
          <p className="text-gray-500 text-center mb-6">Your feedback has been saved and we'll review it soon.</p>
          <div className="flex space-x-4">
            <button
              onClick={handleCloseModal}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
            >
              Close
            </button>
            <button
              onClick={handleBack}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50 transition-colors"
            >
              Submit another report
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col">
        <div className="flex items-center mb-6">
          <button 
            onClick={handleBack}
            className="mr-4 text-gray-500 hover:text-gray-700"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div className="flex items-center">
            <div className="mr-3 text-gray-700">
              {icon}
            </div>
            <h3 className="text-xl font-medium text-gray-900">{title}</h3>
          </div>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="message" className="block text-gray-700 mb-2">
              Your message
            </label>
            <textarea
              id="message"
              rows={6}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Please provide details..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={sending}
            ></textarea>
          </div>
          
          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-md">
              {error}
            </div>
          )}
          
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleBack}
              className="mr-3 px-4 py-2 text-gray-700 hover:text-gray-900"
              disabled={sending}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors disabled:bg-blue-300"
              disabled={sending}
            >
              {sending ? 'Submitting...' : 'Submit'}
            </button>
          </div>
        </form>
      </div>
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleCloseModal}
      title={feedbackType ? '' : 'Need help?'}
      maxWidth="md"
    >
      {feedbackType ? renderForm() : renderOptions()}
    </Modal>
  );
};

export default HelpModal; 