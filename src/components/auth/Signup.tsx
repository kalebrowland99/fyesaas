import { useState } from 'react';
import { motion } from 'framer-motion';
import { signUp, signInWithGoogle } from '../../lib/firebase';
import { useNavigate } from 'react-router-dom';
import Spinner from "../common/Spinner";

const Signup = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [website, setWebsite] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      // Validate form
      if (!fullName || !email || !password) {
        throw new Error('Please fill in all required fields');
      }

      console.log('[SIGNUP DEBUG] Starting signup process for:', email);

      const { user, error: signUpError } = await signUp(email, password, fullName, website);
      
      console.log('[SIGNUP DEBUG] Signup response:', { 
        user: user ? 'exists' : 'null',
        userId: user?.uid,
        userEmail: user?.email,
        error: signUpError?.message 
      });
      
      if (signUpError) {
        console.log('[SIGNUP DEBUG] Signup error:', signUpError.message);
        throw new Error(signUpError.message);
      }

      if (user) {
        console.log('[SIGNUP DEBUG] User created successfully');
        
        // In the future, you can add Firestore document creation here
        // For now, just redirect to dashboard
        console.log('[SIGNUP DEBUG] Redirecting to dashboard...');
        navigate('/dashboard');
      } else {
        console.log('[SIGNUP DEBUG] No user in response data');
        throw new Error('Signup completed but no user data returned');
      }
    } catch (err) {
      console.error('[SIGNUP DEBUG] Signup failed:', err);
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    try {
      setIsGoogleLoading(true);
      setError(null);
      
      const { user, error } = await signInWithGoogle();
      
      if (error) {
        throw error;
      }
      
      if (user) {
        // Redirect to dashboard after successful Google sign up
        navigate('/dashboard');
      }
    } catch (err) {
      console.error('Google sign up error:', err);
      setError('Failed to sign up with Google. Please try again.');
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-white">
      <div className="w-full max-w-[480px] p-6">
        <div className="text-center mb-8">
          <div className="text-center mb-2">
            <div className="flex items-center justify-center">
              <div className="w-16 h-1 bg-[#6B46FF] rounded-full"></div>
              <div className="w-16 h-1 bg-gray-200 rounded-full ml-2"></div>
            </div>
            <span className="inline-block mt-2 text-sm text-gray-500">Step 1 of 2</span>
          </div>

          <h1 className="text-3xl font-bold mb-3">Sign up for free</h1>
          <p className="text-gray-600">Secure our limited time offer</p>

        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <input
              type="text"
              placeholder="Full name"
              className="w-full px-4 py-3 rounded-md bg-gray-100 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#6B46FF]"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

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
              minLength={6}
            />
            <button 
              type="button" 
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M3 3L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M10.584 10.587C10.2087 10.962 9.99778 11.4707 9.99759 12.0013C9.99739 12.5319 10.2079 13.0407 10.583 13.416C10.958 13.7913 11.4667 14.0022 11.9973 14.0024C12.5279 14.0026 13.0367 13.7921 13.412 13.417" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M9.363 5.365C10.2204 5.11972 11.1082 4.99684 12 5C16 5 19.333 7.333 22 12C21.222 13.361 20.388 14.524 19.497 15.488M17.357 17.349C15.726 18.449 13.942 19 12 19C8 19 4.667 16.667 2 12C3.369 9.605 4.913 7.825 6.632 6.659" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              ) : (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 5C16.4183 5 20 8.58172 20 13C20 17.4183 16.4183 21 12 21C7.58172 21 4 17.4183 4 13C4 8.58172 7.58172 5 12 5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M12 15C13.1046 15 14 14.1046 14 13C14 11.8954 13.1046 11 12 11C10.8954 11 10 11.8954 10 13C10 14.1046 10.8954 15 12 15Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </button>
          </div>

          <div>
            <input
              type="text"
              placeholder="Company website (optional)"
              className="w-full px-4 py-3 rounded-md bg-gray-100 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#6B46FF]"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
            <div className="flex items-start mt-2 text-xs text-gray-500">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="flex-shrink-0 mr-2 mt-0.5">
                <path d="M13 16H12V12H11M12 8H12.01M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span>This will help us tailor your account to match your branding and business expression</span>
            </div>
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
                <span className="ml-3">Creating account...</span>
              </div>
            ) : 'Continue'}
          </motion.button>

          <div className="flex items-center justify-center my-4">
            <div className="flex-grow h-px bg-gray-200"></div>
            <span className="px-3 text-gray-500 text-sm">OR</span>
            <div className="flex-grow h-px bg-gray-200"></div>
          </div>

          <motion.button 
            type="button" 
            className="w-full py-3 px-4 border border-gray-300 rounded-xl text-sm font-medium flex items-center justify-center hover:bg-gray-50 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
            onClick={handleGoogleSignUp}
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
                Sign up with Google
              </>
            )}
          </motion.button>

          <div className="text-center mt-6">
            <p className="text-sm text-gray-600">
              Already have an account? <a href="/login" className="text-[#6B46FF] font-medium">Log in</a>
            </p>
          </div>
        </form>

        <div className="mt-8 text-xs text-gray-500 text-center">
          <p>
            By continuing, you agree to our <a href="/terms-of-service" className="text-gray-700">TERMS OF SERVICE</a> and to receive relevant 
            marketing emails. This site is protected by reCAPTCHA and the
            Google <a href="/privacy-policy" className="text-gray-700">Privacy Policy</a> and <a href="/terms-of-service" className="text-gray-700">Terms of Service</a> apply. By adding your website, you 
            acknowledge responsibility for your website content and agree that
            ChatMRR can copy your website brand elements into your ChatMRR
            account.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup; 