# Firebase Setup Guide for ChatMRR

## 1. Create Firebase Project (5 minutes)

### Go to Firebase Console
1. Visit [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project" or "Add project"
3. **Project name:** `chatmrr` (or your preferred name)
4. **Enable Google Analytics:** Yes (recommended)
5. **Analytics account:** Use default or create new
6. Click "Create project"

### Enable Authentication
1. In your Firebase project, go to **Authentication** in the left sidebar
2. Click **Get started**
3. Go to **Sign-in method** tab
4. Enable these providers:
   - **Email/Password** → Enable → Save
   - **Google** → Enable → Save (you'll configure this in step 2)

### Create Firestore Database
1. Go to **Firestore Database** in the left sidebar
2. Click **Create database**
3. **Security rules:** Start in test mode (we'll secure it later)
4. **Location:** Choose closest to your users
5. Click **Done**

## 2. Get Configuration Keys

### Web App Configuration
1. Go to **Project Settings** (gear icon)
2. Scroll down to "Your apps"
3. Click **Web app icon** (`</>`)
4. **App nickname:** `chatmrr-web`
5. **Also set up Firebase Hosting:** No (skip for now)
6. Click **Register app**
7. **Copy the config object** - you'll need this!

### Google OAuth Setup
1. Go to **Authentication → Sign-in method → Google**
2. **Web SDK configuration:**
   - Copy the **Web client ID**
   - Copy the **Web client secret**

## 3. Security Rules (Copy these exactly)

### Firestore Rules
Go to **Firestore Database → Rules** and replace with:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read/write their own data
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Stripe connections - users can only access their own
    match /stripe_connections/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Chat conversations - users can only access their own
    match /conversations/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Public read access for app configuration (if needed)
    match /config/{document} {
      allow read: if true;
    }
  }
}
```

## 4. What to Copy to .env File

After completing steps 1-3, you'll have these values to add to your `.env` file:

```bash
# Firebase Configuration (replace with your actual values)
VITE_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef123456789

# Google OAuth (from Authentication settings)
VITE_GOOGLE_CLIENT_ID=123456789012-abcdefghijklmnop.apps.googleusercontent.com

# Stripe (you'll get these from Stripe dashboard)
STRIPE_CLIENT_ID=ca_xxxxx
STRIPE_SECRET_KEY=sk_test_xxxxx
STRIPE_PUBLISHABLE_KEY=pk_test_xxxxx
```

## 5. Test Your Setup

Once you've added the config to `.env`, the app will automatically connect to your Firebase project and you can test:

1. **Sign up with email/password**
2. **Sign in with Google**
3. **User data storage in Firestore**
4. **Stripe OAuth integration**

---

**Next:** Run the setup commands I'll provide to complete the integration!
