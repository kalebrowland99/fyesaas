# ChatMRR

A modern chat application built with React and Firebase, based on the cursor-gb boilerplate.

## Features

- User authentication (signup, login, logout) with Firebase Auth
- Google OAuth integration
- Modern, responsive UI design
- Ready for chat application development

## Tech Stack

- React
- TypeScript
- Tailwind CSS
- Framer Motion for animations
- Firebase for authentication and database

## Getting Started

### Prerequisites

- Node.js (v16 or later)
- npm or yarn
- A Supabase account and project
- A Vercel account

### Firebase Setup

1. Create a new Firebase project at [https://console.firebase.google.com](https://console.firebase.google.com)
2. Enable Authentication and configure sign-in methods (Email/Password and Google)
3. Create a Firestore database (optional, for future features)
4. Get your Firebase configuration from Project Settings

### Installation

1. Clone the repository
```bash
git clone https://github.com/yourusername/chatmrr.git
cd chatmrr
```

2. Install dependencies
```bash
npm install
```

3. Create a `.env` file in the root directory with your Firebase credentials:
```
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=your-app-id
```

## Project Structure

- `/src/components` - React components
- `/src/lib` - Utility functions and API integrations
- `/src/assets` - Static assets

## Available Scripts

- `npm run build` - Build for production
- `npm run lint` - Run ESLint
- `npm run deploy` - Deploy to Vercel

## Deployment

To deploy your ChatMRR application:

```bash
npm run deploy
```

This will deploy your application to Vercel for testing and debugging.

## License

MIT
# cursor-gb
