import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  updateProfile,
  User
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  serverTimestamp,
  collection,
  query,
  where,
  getDocs
} from 'firebase/firestore';

// Firebase configuration - will be populated from environment variables
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

// Check if Firebase is properly configured
const isFirebaseConfigured = firebaseConfig.apiKey && 
  firebaseConfig.authDomain && 
  firebaseConfig.projectId;

console.log('🔥 [FIREBASE] Configuration check:');
console.log('  - apiKey:', !!firebaseConfig.apiKey);
console.log('  - authDomain:', !!firebaseConfig.authDomain);
console.log('  - projectId:', !!firebaseConfig.projectId);
console.log('  - isConfigured:', isFirebaseConfigured);

if (!isFirebaseConfigured) {
  console.warn(
    '🔥 Firebase not configured. Please follow FIREBASE_SETUP.md to set up your Firebase project and add credentials to .env file.'
  );
}

// Initialize Firebase
let app: any = null;
let auth: any = null;
let db: any = null;
let googleProvider: any = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  
  // Google Auth Provider
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({
    prompt: 'select_account'
  });
} else {
  console.log('🔧 Firebase will be initialized once configuration is provided');
}

export { auth, db, googleProvider };

// User profile interface
export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  emailVerified: boolean;
  createdAt: string;
  lastLoginAt: string;
  provider: 'email' | 'google';
}


// Create user profile in Firestore
async function createUserProfile(user: User, additionalData: any = {}) {
  if (!db) return;
  
  const userRef = doc(db, 'users', user.uid);
  const userDoc = await getDoc(userRef);
  
  if (!userDoc.exists()) {
    const { displayName, email, photoURL } = user;
    const createdAt = new Date().toISOString();
    
    try {
      await setDoc(userRef, {
        displayName: displayName || additionalData.displayName || '',
        email,
        photoURL: photoURL || '',
        emailVerified: user.emailVerified,
        createdAt,
        lastLoginAt: createdAt,
        provider: additionalData.provider || 'email',
        ...additionalData
      });
    } catch (error) {
      console.error('Error creating user profile:', error);
    }
  } else {
    // Update last login time
    try {
      await updateDoc(userRef, {
        lastLoginAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error updating last login:', error);
    }
  }
}

// Authentication functions
export async function signUp(email: string, password: string, fullName: string, website?: string) {
  if (!isFirebaseConfigured || !auth) {
    return { 
      user: null,
      error: { message: 'Firebase not configured. Please set up your Firebase project.' } 
    };
  }

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Update the user's display name
    await updateProfile(user, {
      displayName: fullName
    });
    
    // Create user profile in Firestore
    await createUserProfile(user, {
      displayName: fullName,
      website: website || '',
      provider: 'email'
    });
    
    return { 
      user: user,
      error: null 
    };
  } catch (error: any) {
    console.error('Sign up error:', error);
    return { 
      user: null,
      error: { message: error.message } 
    };
  }
}

export async function signIn(email: string, password: string) {
  if (!isFirebaseConfigured || !auth) {
    return { 
      user: null,
      error: { message: 'Firebase not configured. Please set up your Firebase project.' } 
    };
  }

  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Update user profile with last login
    await createUserProfile(user, { provider: 'email' });
    
    return { 
      user: user,
      error: null 
    };
  } catch (error: any) {
    console.error('Sign in error:', error);
    let errorMessage = 'An error occurred during sign in';
    
    switch (error.code) {
      case 'auth/user-not-found':
        errorMessage = 'No account found with this email address';
        break;
      case 'auth/wrong-password':
        errorMessage = 'Incorrect password';
        break;
      case 'auth/invalid-email':
        errorMessage = 'Invalid email address';
        break;
      case 'auth/user-disabled':
        errorMessage = 'This account has been disabled';
        break;
      default:
        errorMessage = error.message;
    }
    
    return { 
      user: null,
      error: { message: errorMessage } 
    };
  }
}

export async function signInWithGoogle() {
  if (!isFirebaseConfigured || !auth || !googleProvider) {
    return { 
      user: null,
      error: { message: 'Firebase or Google authentication not configured properly' } 
    };
  }

  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    
    // Create or update user profile
    await createUserProfile(user, { 
      provider: 'google',
      displayName: user.displayName || '',
      photoURL: user.photoURL || ''
    });
    
    return { 
      user: user,
      error: null 
    };
  } catch (error: any) {
    console.error('Google sign in error:', error);
    let errorMessage = 'An error occurred during Google sign in';
    
    switch (error.code) {
      case 'auth/popup-closed-by-user':
        errorMessage = 'Sign in was cancelled';
        break;
      case 'auth/popup-blocked':
        errorMessage = 'Popup was blocked by browser. Please allow popups and try again';
        break;
      case 'auth/cancelled-popup-request':
        errorMessage = 'Sign in was cancelled';
        break;
      default:
        errorMessage = error.message;
    }
    
    return { 
      user: null,
      error: { message: errorMessage } 
    };
  }
}

export async function signOut() {
  if (!isFirebaseConfigured || !auth) {
    return { error: { message: 'Firebase not configured' } };
  }

  try {
    await firebaseSignOut(auth);
    return { error: null };
  } catch (error: any) {
    console.error('Sign out error:', error);
    return { error: { message: error.message } };
  }
}

export async function resetPasswordForEmail(email: string) {
  if (!isFirebaseConfigured || !auth) {
    return { error: { message: 'Firebase not configured' } };
  }

  try {
    await sendPasswordResetEmail(auth, email);
    return { error: null };
  } catch (error: any) {
    console.error('Password reset error:', error);
    let errorMessage = 'An error occurred while sending password reset email';
    
    switch (error.code) {
      case 'auth/user-not-found':
        errorMessage = 'No account found with this email address';
        break;
      case 'auth/invalid-email':
        errorMessage = 'Invalid email address';
        break;
      default:
        errorMessage = error.message;
    }
    
    return { error: { message: errorMessage } };
  }
}

export function getCurrentUser(): User | null {
  if (!isFirebaseConfigured || !auth) {
    // Return mock user for development
    return {
      uid: 'uD1tsgcWpigYLnjfJBunwca3Hwb2',
      email: 'dev@example.com',
      displayName: 'Development User'
    } as User;
  }
  return auth.currentUser;
}

export function onAuthStateChange(callback: (user: User | null) => void) {
  if (!isFirebaseConfigured || !auth) {
    // Simulate auth state change with mock user for development
    const mockUser = {
      uid: 'uD1tsgcWpigYLnjfJBunwca3Hwb2',
      email: 'dev@example.com',
      displayName: 'Development User'
    } as User;
    
    console.log('🔥 [FIREBASE] Setting up mock authentication with user:', mockUser);
    
    // Call callback immediately with mock user
    setTimeout(() => {
      console.log('🔥 [FIREBASE] Triggering auth state change with mock user');
      callback(mockUser);
    }, 500);
    
    return () => {}; // Return unsubscribe function
  }
  
  return onAuthStateChanged(auth, callback);
}

// Get user profile from Firestore
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (!db) return null;
  
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      return { uid, ...userDoc.data() } as UserProfile;
    }
    return null;
  } catch (error) {
    console.error('Error getting user profile:', error);
    return null;
  }
}

// Update user profile
export async function updateUserProfile(uid: string, updates: Partial<UserProfile>) {
  if (!db) return { error: { message: 'Database not configured' } };
  
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp()
    });
    return { error: null };
  } catch (error: any) {
    console.error('Error updating user profile:', error);
    return { error: { message: error.message } };
  }
}

// Helper function to get session (compatible with existing patterns)
export async function getSession() {
  const user = getCurrentUser();
  return {
    data: {
      session: user ? { user } : null
    },
    error: null
  };
}

// Check if Firebase is ready
export function isFirebaseReady(): boolean {
  return isFirebaseConfigured;
}
