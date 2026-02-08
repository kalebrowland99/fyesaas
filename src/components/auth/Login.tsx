import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { signIn, signInWithGoogle, getCurrentUser } from '../../lib/firebase';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import Spinner from '../common/Spinner';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const isInvitation = searchParams.get('invitation') === 'true';
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const savedEmail = localStorage.getItem('invitedEmail');
    if (savedEmail) {
      setEmail(savedEmail);
      localStorage.removeItem('invitedEmail');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      if (!email || !password) {
        throw new Error('Please fill in all required fields');
      }

      const { user: signInUser, error: signInError } = await signIn(email, password);

      if (signInError) {
        throw new Error(signInError.message);
      }

      if (signInUser) {
        const invitationRedirectUrl = localStorage.getItem('redirectAfterLogin');
        if (invitationRedirectUrl) {
          localStorage.removeItem('redirectAfterLogin');
          window.location.href = invitationRedirectUrl;
          return;
        }

        const from = location.state?.from?.pathname || null;

        // For now, just redirect to dashboard since we're removing the complex backend logic
        // In the future, you can add Firebase Firestore queries here for user profiles
        navigate(from || '/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setIsGoogleLoading(true);
      setError(null);

      const { user, error } = await signInWithGoogle();

      if (error) {
        throw error;
      }

      if (user) {
        // Redirect to dashboard after successful Google sign in
        navigate('/dashboard');
      }
    } catch (err) {
      console.error('Google sign in error:', err);
      setError('Failed to authenticate with Google. Please try again.');
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-white">
      <div className="w-full max-w-[480px] p-6">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-3">
            {isInvitation ? "Project Invitation" : "Welcome back"}
          </h1>
          <p className="text-gray-600">
            {isInvitation
              ? "Sign in to access the project you've been invited to"
              : "Log in to your ChatMRR account"}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        {isInvitation && (
          <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg mb-6 text-sm">
            <p className="font-semibold">Important for Invited Clients:</p>
            <p className="mt-1">
              If this is your first time signing in or you used a magic link previously, you might not have a password set.
              To create or reset your password, please use the <a href="/forgot-password" className="underline font-medium">Forgot password?</a> link below.
            </p>
          </div>
        )}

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

          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              className="w-full px-4 py-3 rounded-md bg-gray-100 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#6B46FF]"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M3 3L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M10.584 10.587C10.2087 10.962 9.99778 11.4707 9.99759 12.0013C9.99739 12.5319 10.2079 13.0407 10.583 13.416C10.958 13.7913 11.4667 14.0022 11.9973 14.0024C12.5279 14.0026 13.0367 13.7921 13.412 13.417" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M9.363 5.365C10.2204 5.11972 11.1082 4.99684 12 5C16 5 19.333 7.333 22 12C21.222 13.361 20.388 14.524 19.497 15.488M17.357 17.349C15.726 18.449 13.942 19 12 19C8 19 4.667 16.667 2 12C3.369 9.605 4.913 7.825 6.632 6.659" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 5C16.4183 5 20 8.58172 20 13C20 17.4183 16.4183 21 12 21C7.58172 21 4 17.4183 4 13C4 8.58172 7.58172 5 12 5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M12 15C13.1046 15 14 14.1046 14 13C14 11.8954 13.1046 11 12 11C10.8954 11 10 11.8954 10 13C10 14.1046 10.8954 15 12 15Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          </div>

          <div className="flex justify-end">
            <a href="/forgot-password" className="text-sm text-[#6B46FF]">Forgot password?</a>
          </div>

          <motion.button
            type="submit"
            className="w-full py-4 bg-[#6B46FF] text-white rounded-xl font-semibold hover:bg-[#5B3AE8] transition-all disabled:opacity-70 disabled:cursor-not-allowed"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            disabled={isLoading}
          >
            {isLoading ? (
              <div className="flex items-center justify-center">
                <Spinner size="h-5 w-5" />
                <span className="ml-3">Logging in...</span>
              </div>
            ) : isInvitation ? 'Access Project' : 'Log in'}
          </motion.button>

          <div className="flex items-center justify-center my-4">
            <div className="flex-grow h-px bg-gray-200"></div>
            <span className="px-3 text-gray-500 text-sm">OR</span>
            <div className="flex-grow h-px bg-gray-200"></div>
          </div>

          <motion.button
            type="button"
            className="w-full py-3 px-4 border border-gray-300 rounded-xl text-sm font-medium flex items-center justify-center hover:bg-gray-50 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
            onClick={handleGoogleSignIn}
            disabled={isGoogleLoading}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
          >
            {isGoogleLoading ? (
              <div className="flex items-center justify-center">
                <Spinner size="h-5 w-5" />
                <span className="ml-3">Connecting...</span>
              </div>
            ) : (
              <>
                <svg className="w-5 h-5 mr-2" viewBox="0 0 48 48">
                  <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z" />
                  <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z" />
                  <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z" />
                  <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z" />
                </svg>
                Sign in with Google
              </>
            )}
          </motion.button>

          <div className="text-center mt-6">
            <p className="text-sm text-gray-600">
              Don't have an account? <a href="/signup" className="text-[#6B46FF] font-medium">Sign up</a>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login; 