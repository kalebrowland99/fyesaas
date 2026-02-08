import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { signOut } from '../../lib/supabase';
import Spinner from '../common/Spinner';

const Logout = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const performLogout = async () => {
      // Perform the signOut operation
      await signOut();
      
      // Clear any local storage items related to the application
      Object.keys(localStorage)
        .filter(key => key.startsWith('gummybook_'))
        .forEach(key => localStorage.removeItem(key));
      
      // Redirect to home with signout flag
      navigate('/?signout=true', { replace: true });
    };

    performLogout();
  }, [navigate]);

  // Show minimal loading while logout occurs
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="flex flex-col items-center">
        <Spinner size="h-10 w-10" />
        <h2 className="text-xl font-medium text-gray-700 mt-4">Signing out...</h2>
      </div>
    </div>
  );
};

export default Logout; 