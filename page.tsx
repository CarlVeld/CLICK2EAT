"use client"

import { useState, useEffect } from "react"
import { AnimatePresence } from "framer-motion"
import LoadingScreen from "@/components/LoadingScreen"
import AuthScreen from "@/components/AuthScreen"
import MenuScreen from "@/components/MenuScreen"
import AdminDashboard from "@/components/AdminDashboard"
import { auth, db } from "@/lib/firebase"
import { onAuthStateChanged } from "firebase/auth"
import { doc, getDoc } from "firebase/firestore"
import type { User } from "@/types"

export default function Home() {
  const [showLoading, setShowLoading] = useState(true)
  const [user, setUser] = useState<User | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [authChecked, setAuthChecked] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    console.log("[v0] App starting...")
    console.log("[v0] Firebase Auth:", auth ? "initialized" : "not initialized")
    console.log("[v0] Firebase DB:", db ? "initialized" : "not initialized")

    const loadingTimer = setTimeout(() => {
      console.log("[v0] Loading screen timer complete")
      setShowLoading(false)
    }, 1000)

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      console.log("[v0] Auth state changed:", firebaseUser ? `User: ${firebaseUser.uid}` : "No user")

      if (firebaseUser) {
        try {
          console.log("[v0] Fetching user data from Firestore...")
          const userDoc = await getDoc(doc(db, "users", firebaseUser.uid))

          if (userDoc.exists()) {
            const userData = userDoc.data() as User
            console.log("[v0] User data loaded:", userData)
            setUser(userData)
            setIsAdmin(userData.isAdmin || false)
          } else {
            console.error("[v0] User document does not exist in Firestore")
            setError("User data not found. Please contact support.")
          }
        } catch (error) {
          console.error("[v0] Error fetching user data:", error)
          setError("Failed to load user data. Please try again.")
        }
      } else {
        setUser(null)
        setIsAdmin(false)
      }
      setAuthChecked(true)
    })

    return () => {
      clearTimeout(loadingTimer)
      unsubscribe()
    }
  }, [])

  console.log("[v0] Render state:", { showLoading, authChecked, user: user ? "logged in" : "not logged in", isAdmin })

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center p-8">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Error</h1>
          <p className="text-gray-700 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-green-500 text-white rounded-xl font-medium hover:bg-green-600"
          >
            Reload Page
          </button>
        </div>
      </div>
    )
  }

  if (showLoading || !authChecked) {
    return <LoadingScreen />
  }

  return (
    <main className="min-h-screen bg-white">
      <AnimatePresence mode="wait">
        {!user ? (
          <AuthScreen key="auth" />
        ) : isAdmin ? (
          <AdminDashboard key="admin" user={user} />
        ) : (
          <MenuScreen key="menu" user={user} />
        )}
      </AnimatePresence>
    </main>
  )
}
