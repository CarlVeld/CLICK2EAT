# Admin Login Instructions

## Admin Credentials

To login as an admin, use the following credentials:

**Email:** admin@coopmenu.com  
**Password:** admin123

## How to Login as Admin

1. Go to the login screen
2. Click the **"Login as Admin"** button (it will turn red when activated)
3. Enter the admin email and password above
4. Click **"Login as Admin"** to access the admin dashboard

## Setting Up the Admin Account

Before you can login as admin, you need to create this account in Firebase:

### Option 1: Manual Setup (Recommended)

1. Go to Firebase Console > Authentication
2. Add a new user with:
   - Email: admin@coopmenu.com
   - Password: admin123

3. Copy the UID of this user
4. Go to Firestore Database > users collection
5. Create or update a document with the UID as the document ID:
   \`\`\`
   {
     "uid": "[the user's UID]",
     "name": "Admin",
     "phone": "0000000000",
     "lrn": null,
     "isStudent": false,
     "isAdmin": true,
     "createdAt": [current timestamp]
   }
   \`\`\`

### Option 2: Sign Up First

1. Temporarily use the regular signup with email: admin@coopmenu.com and password: admin123
2. Go to Firestore and change the `isAdmin` field to `true` for this user
3. Now you can use the admin login button

## Changing Admin Credentials

To change the admin email or password, edit the constants in `components/AuthScreen.tsx`:

\`\`\`typescript
const ADMIN_EMAIL = "admin@coopmenu.com"
const ADMIN_PASSWORD = "admin123"
\`\`\`

Make sure to update the Firebase Authentication user as well.
