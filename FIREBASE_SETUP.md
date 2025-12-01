# Firebase Setup Instructions

Your Firebase configuration has been added to the project!

## What's Been Configured

- **Project ID**: coop-app-5becc
- **Storage Bucket**: coop-app-5becc.firebasestorage.app
- **API Key**: AIzaSyAnBNyBVQ_XkffQed5GN0w2oYf1Ozmrl4k
- **Messaging Sender ID**: 344617807314

## Next Steps

### 1. Get Your App ID
You need to add the `NEXT_PUBLIC_FIREBASE_APP_ID` value:
1. Go to [Firebase Console](https://console.firebase.google.com/project/coop-app-5becc/settings/general)
2. Scroll down to "Your apps"
3. Copy the `appId` value (looks like: 1:344617807314:web:xxxxxxxxxx)
4. Update it in `.env.local`

### 2. Enable Authentication
1. Go to [Firebase Console](https://console.firebase.google.com/project/coop-app-5becc/authentication)
2. Click "Get Started"
3. Enable "Email/Password" sign-in method

### 3. Setup Firestore Database
1. Go to [Firebase Console](https://console.firebase.google.com/project/coop-app-5becc/firestore)
2. Click "Create database"
3. Choose "Start in test mode" (we'll add security rules later)
4. Select your preferred location

### 4. Add Security Rules
After testing, add these Firestore security rules:

\`\`\`
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      allow read: if request.auth != null && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.isAdmin == true;
    }
    
    match /menuItems/{itemId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.isAdmin == true;
    }
    
    match /orders/{orderId} {
      allow read: if request.auth != null && (resource.data.userId == request.auth.uid || get(/databases/$(database)/documents/users/$(request.auth.uid)).data.isAdmin == true);
      allow create: if request.auth != null && request.resource.data.userId == request.auth.uid;
      allow update: if request.auth != null && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.isAdmin == true;
    }
  }
}
\`\`\`

### 5. Create Admin Account
1. Sign up for a new account in the app
2. Go to Firestore in Firebase Console
3. Find the `users` collection
4. Find your user document
5. Add a field: `isAdmin` (boolean) = `true`

## Troubleshooting

- If signup doesn't work, check the browser console for errors
- Make sure you've enabled Email/Password authentication
- Verify all environment variables are set correctly
- Restart your development server after adding environment variables
