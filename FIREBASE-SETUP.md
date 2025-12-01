# Firebase Setup Instructions

Your Firebase credentials have been configured in `.env.local.example`.

## Quick Setup Steps

1. **Copy the environment file:**
   \`\`\`bash
   cp .env.local.example .env.local
   \`\`\`

2. **Enable Firebase Authentication:**
   - Go to [Firebase Console](https://console.firebase.google.com/project/coop-app-5becc)
   - Navigate to **Authentication** > **Sign-in method**
   - Enable **Email/Password** authentication

3. **Set up Firestore Database:**
   - Go to **Firestore Database** in Firebase Console
   - Click **Create database**
   - Start in **Test mode** (for development) or **Production mode**
   - Choose your preferred location

4. **Add Firestore Security Rules (IMPORTANT):**
   
   Go to **Firestore Database** > **Rules** tab and paste these rules:

   \`\`\`javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       // Users collection - allow users to create and read their own data
       match /users/{userId} {
         allow create: if request.auth != null && request.auth.uid == userId;
         allow read, update: if request.auth != null && request.auth.uid == userId;
         allow read: if request.auth != null && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.isAdmin == true;
       }
       
       // Menu items collection
       match /menuItems/{itemId} {
         allow read: if request.auth != null;
         allow write: if request.auth != null && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.isAdmin == true;
       }
       
       // Orders collection
       match /orders/{orderId} {
         allow read: if request.auth != null && 
                       (resource.data.userId == request.auth.uid || 
                        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.isAdmin == true);
         allow create: if request.auth != null && request.resource.data.userId == request.auth.uid;
         allow update: if request.auth != null && 
                         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.isAdmin == true;
       }
     }
   }
   \`\`\`

   Click **Publish** to save the rules.

5. **Create an Admin Account:**
   - Sign up through the app with your credentials
   - Go to Firebase Console > **Firestore Database** > **Data** tab
   - Find your user document in the `users` collection
   - Click on your user document
   - Click **Add field**: 
     - Field: `isAdmin`
     - Type: `boolean`
     - Value: `true`

6. **Run the app:**
   \`\`\`bash
   npm install
   npm run dev
   \`\`\`

## Common Issues

### "Missing or insufficient permissions" error
This means your Firestore security rules are not set up correctly. Make sure you:
1. Created the Firestore database in Firebase Console
2. Added the security rules from step 4 above
3. Clicked **Publish** to save the rules

### Can't access admin dashboard
Make sure you manually set `isAdmin: true` in your user document in Firestore.

## Testing

- **Customer Login:** Sign up as a regular user to access the menu and place orders
- **Admin Login:** Use the account you made admin to access the admin dashboard
- **Real-time Sync:** Open the app on multiple devices to see orders sync in real-time

Your COOP MENU app is now ready to use!
