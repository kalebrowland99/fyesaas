import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, LogOutIcon, UserIcon, SettingsIcon, CreditCardIcon } from 'lucide-react';
import { signOut, getCurrentUser, getUserProfile, UserProfile as UserProfileType } from '@/lib/firebase';
import { cn } from '@/lib/utils';

interface UserProfileProps {
  onSignOut?: () => void;
  onOpenAuth?: () => void;
}

export function UserProfile({ onSignOut, onOpenAuth }: UserProfileProps) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileType | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const currentUser = getCurrentUser();
    setUser(currentUser);
    
    if (currentUser) {
      loadUserProfile(currentUser.uid);
    }
  }, []);

  const loadUserProfile = async (uid: string) => {
    try {
      const profile = await getUserProfile(uid);
      setUserProfile(profile);
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    try {
      await signOut();
      setUser(null);
      setUserProfile(null);
      setShowDropdown(false);
      onSignOut?.();
    } catch (error) {
      console.error('Error signing out:', error);
    } finally {
      setLoading(false);
    }
  };

  // If no user, show sign in button
  if (!user) {
    return (
      <motion.button
        onClick={onOpenAuth}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <UserIcon className="w-4 h-4" />
        Sign In
      </motion.button>
    );
  }

  const displayName = userProfile?.displayName || user.displayName || 'User';
  const email = user.email || '';
  const photoURL = user.photoURL || userProfile?.photoURL;

  return (
    <div className="relative">
      {/* User Avatar/Button */}
      <motion.button
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-100 transition-colors"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        {photoURL ? (
          <img
            src={photoURL}
            alt={displayName}
            className="w-8 h-8 rounded-full object-cover"
          />
        ) : (
          <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
            {displayName.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="hidden md:block text-left">
          <div className="text-sm font-medium text-gray-900 truncate max-w-32">
            {displayName}
          </div>
          <div className="text-xs text-gray-500 truncate max-w-32">
            {email}
          </div>
        </div>
      </motion.button>

      {/* Dropdown Menu */}
      <AnimatePresence>
        {showDropdown && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-10"
              onClick={() => setShowDropdown(false)}
            />
            
            {/* Menu */}
            <motion.div
              className="absolute right-0 top-full mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 z-20"
              initial={{ opacity: 0, scale: 0.95, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              transition={{ duration: 0.15 }}
            >
              {/* User Info Header */}
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  {photoURL ? (
                    <img
                      src={photoURL}
                      alt={displayName}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-medium">
                      {displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-900 truncate">
                      {displayName}
                    </div>
                    <div className="text-sm text-gray-500 truncate">
                      {email}
                    </div>
                    {userProfile?.provider && (
                      <div className="text-xs text-gray-400 capitalize">
                        via {userProfile.provider}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Menu Items */}
              <div className="py-2">
                <button
                  onClick={() => {
                    setShowDropdown(false);
                    // Add profile editing functionality here
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2 text-left text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <UserIcon className="w-4 h-4" />
                  <span>Profile Settings</span>
                </button>
                
                <button
                  onClick={() => {
                    setShowDropdown(false);
                    // Add account settings functionality here
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2 text-left text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <SettingsIcon className="w-4 h-4" />
                  <span>Account Settings</span>
                </button>
                
                <button
                  onClick={() => {
                    setShowDropdown(false);
                    // Add billing functionality here
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2 text-left text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <CreditCardIcon className="w-4 h-4" />
                  <span>Billing & Plans</span>
                </button>
              </div>

              {/* Sign Out */}
              <div className="border-t border-gray-200 py-2">
                <button
                  onClick={handleSignOut}
                  disabled={loading}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-2 text-left text-red-600 hover:bg-red-50 transition-colors",
                    loading && "opacity-50 cursor-not-allowed"
                  )}
                >
                  <LogOutIcon className="w-4 h-4" />
                  <span>{loading ? 'Signing out...' : 'Sign Out'}</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
