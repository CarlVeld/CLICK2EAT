# Admin Setup Guide

## Quick Setup for User: HjOvea3fqdeIfgIOHC00nkq5eEO2

### Method 1: Firebase Console (Recommended)

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select project: **coop-app-5becc**
3. Click **Firestore Database** in left menu
4. Click on **users** collection
5. Find and click on document: **HjOvea3fqdeIfgIOHC00nkq5eEO2**
6. Find the `isAdmin` field
7. Click on the `false` value and change it to `true`
8. Click **Update**
9. Logout and login again to see Admin Dashboard

### Method 2: Browser Console Script

1. Make sure you're logged in to the app
2. Open browser DevTools (F12 or Right Click > Inspect)
3. Go to **Console** tab
4. Paste this code and press Enter:

\`\`\`javascript
import('firebase/firestore').then(({ doc, updateDoc }) => {
  import('./lib/firebase').then(({ db }) => {
    const userRef = doc(db, 'users', 'HjOvea3fqdeIfgIOHC00nkq5eEO2');
    updateDoc(userRef, { isAdmin: true }).then(() => {
      console.log('Admin status updated! Please logout and login again.');
      alert('You are now an admin! Please logout and login again.');
    }).catch(console.error);
  });
});
\`\`\`

5. Logout and login again

### Verify Admin Access

After setting admin status:
- Logout from the app
- Login again with your credentials
- You should be redirected to the **Admin Dashboard** instead of the menu
- Admin Dashboard shows order management, menu management, and statistics

## Firestore Security Rules

Make sure your Firestore rules allow admin updates. Add this to your rules:

\`\`\`
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      allow read: if request.auth != null;
    }
    
    match /menuItems/{itemId} {
      allow read: if true;
      allow write: if request.auth != null && 
                     get(/databases/$(database)/documents/users/$(request.auth.uid)).data.isAdmin == true;
    }
    
    match /orders/{orderId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null;
      allow update: if request.auth != null && 
                      (request.auth.uid == resource.data.userId || 
                       get(/databases/$(database)/documents/users/$(request.auth.uid)).data.isAdmin == true);
    }
  }
}
