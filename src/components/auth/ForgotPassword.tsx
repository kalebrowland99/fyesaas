import { useState } from 'react';
import { motion } from 'framer-motion';
import { resetPasswordForEmail } from '../../lib/supabase';
import { Link } from 'react-router-dom';
import Spinner from '../common/Spinner';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccess(false);

    try {
      if (!email) {
        throw new Error('Please enter your email address');
      }

      const { error: resetError } = await resetPasswordForEmail(email);
      
      if (resetError) {
        throw new Error(resetError.message);
      }

      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-white">
      <div className="w-full max-w-[480px] p-6">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-3">Reset your password</h1>
          <p className="text-gray-600">
            {!success 
              ? "Enter your email to receive a password reset link" 
              : "Check your email for password reset instructions"}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        {success ? (
          <div className="text-center">
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4">
              We've sent a password reset link to <strong>{email}</strong>. Please check your email.
            </div>
            <Link to="/login" className="text-[#6B46FF] hover:underline">
              Return to login
            </Link>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <input
                type="email"
                placeholder="Email"
                className="w-full px-4 py-3 rounded-md bg-gray-100 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#6B46FF]"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <motion.button
              type="submit"
              className="w-full py-4 bg-[#6B46FF] text-white rounded-xl font-semibold hover:bg-[#5B3AE8] transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Spinner size="h-5 w-5" />
                  <span className="ml-3">Sending...</span>
                </>
              ) : 'Send Reset Link'}
            </motion.button>

            <div className="text-center mt-4">
              <Link to="/login" className="text-[#6B46FF] hover:underline">
                Back to login
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword; 