import { initializeApp, getApps, getApp } from "firebase/app"
import { getAuth } from "firebase/auth"
import { getFirestore } from "firebase/firestore"
import { getStorage } from "firebase/storage"

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyAnBNyBVQ_XkffQed5GN0w2oYf1Ozmrl4k",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "coop-app-5becc.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "coop-app-5becc",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "coop-app-5becc.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "344617807314",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:344617807314:android:861d6810234be33b70ec0b",
}

console.log("[v0] Initializing Firebase with config:", {
  ...firebaseConfig,
  apiKey: firebaseConfig.apiKey.substring(0, 10) + "...",
})

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp()
const auth = getAuth(app)
const db = getFirestore(app)
const storage = getStorage(app)

console.log("[v0] Firebase initialized successfully")
console.log("[v0] Auth:", auth ? "Ready" : "Not initialized")
console.log("[v0] Firestore:", db ? "Ready" : "Not initialized")

export { app, auth, db, storage }
