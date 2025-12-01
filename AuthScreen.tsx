"use client"

import type React from "react"

import { useState } from "react"
import { motion } from "framer-motion"
import { Mail, Phone, User, GraduationCap, Lock, AlertCircle, Shield } from "lucide-react"
import { auth, db } from "@/lib/firebase"
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth"
import { doc, setDoc, serverTimestamp } from "firebase/firestore"

export default function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true)
  const [isStudent, setIsStudent] = useState(true)
  const [isAdminMode, setIsAdminMode] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    lrn: "",
    email: "",
    password: "",
  })

  const ADMIN_EMAIL = "admin@coopmenu.com"
  const ADMIN_PASSWORD = "admin123"

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    console.log("[v0] Starting authentication process...")
    console.log("[v0] isAdminMode:", isAdminMode)
    console.log("[v0] isLogin:", isLogin)
    console.log("[v0] Form data:", { ...formData, password: "***" })

    try {
      if (isAdminMode) {
        console.log("[v0] Attempting admin login...")
        if (formData.email === ADMIN_EMAIL && formData.password === ADMIN_PASSWORD) {
          await signInWithEmailAndPassword(auth, formData.email, formData.password)
          console.log("[v0] Admin login successful!")
        } else {
          setError("Invalid admin credentials. Please check your email and password.")
          setLoading(false)
          return
        }
      } else {
        if (isLogin) {
          console.log("[v0] Attempting regular login...")
          await signInWithEmailAndPassword(auth, formData.email, formData.password)
          console.log("[v0] Login successful!")
        } else {
          console.log("[v0] Attempting signup...")
          const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password)
          console.log("[v0] User created in Auth:", userCredential.user.uid)

          console.log("[v0] Creating user document in Firestore...")
          await setDoc(doc(db, "users", userCredential.user.uid), {
            uid: userCredential.user.uid,
            name: formData.name,
            phone: formData.phone,
            lrn: isStudent ? formData.lrn : null,
            isStudent: isStudent,
            isAdmin: false,
            createdAt: serverTimestamp(),
          })
          console.log("[v0] User document created successfully!")
        }
      }
    } catch (error: any) {
      console.error("[v0] Authentication error:", error)
      console.error("[v0] Error code:", error.code)
      console.error("[v0] Error message:", error.message)

      if (error.code === "auth/wrong-password") {
        setError("Incorrect password. Please try again.")
      } else if (error.code === "auth/user-not-found") {
        setError("No account found with this email.")
      } else if (error.code === "auth/email-already-in-use") {
        setError("Email is already registered. Please login instead.")
      } else if (error.code === "auth/weak-password") {
        setError("Password should be at least 6 characters.")
      } else if (error.code === "auth/invalid-email") {
        setError("Please enter a valid email address.")
      } else if (error.code === "auth/invalid-credential") {
        setError("Invalid email or password. Please check your credentials.")
      } else {
        setError(error.message || "An error occurred. Please try again.")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen flex items-center justify-center p-4 bg-white"
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="bg-white rounded-3xl p-8 shadow-2xl border-2 border-green-100">
          <div className="text-center mb-8">
            <motion.div
              animate={{
                rotate: [0, 5, -5, 0],
                scale: [1, 1.05, 1],
              }}
              transition={{ duration: 3, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
              className="inline-flex items-center justify-center mb-4"
            >
              <div
                className={`w-20 h-20 bg-gradient-to-br ${
                  isAdminMode ? "from-red-500 to-orange-600" : "from-emerald-500 to-green-600"
                } rounded-2xl shadow-lg ${
                  isAdminMode ? "shadow-red-500/50" : "shadow-emerald-500/50"
                } flex items-center justify-center shimmer`}
              >
                {isAdminMode ? (
                  <Shield className="w-12 h-12 text-white" />
                ) : (
                  <img src="/logo.png" alt="COOP MENU" className="w-16 h-16 object-contain" />
                )}
              </div>
            </motion.div>
            <h1 className="text-5xl font-bold bg-gradient-to-r from-emerald-600 to-green-600 bg-clip-text text-transparent mb-2">
              COOP MENU
            </h1>
            <p className="text-gray-600 mt-2 font-medium">
              {isAdminMode ? "Admin Login" : isLogin ? "Welcome back!" : "Create your account"}
            </p>
          </div>

          {isLogin && (
            <div className="mb-6 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setIsAdminMode(!isAdminMode)
                  setError("")
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all duration-300 ${
                  isAdminMode
                    ? "bg-red-500 text-white shadow-lg shadow-red-500/50"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                <Shield size={18} />
                <span className="text-sm font-medium">{isAdminMode ? "Admin Mode" : "Login as Admin"}</span>
              </button>
            </div>
          )}

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3"
            >
              <AlertCircle className="text-red-500 mt-0.5 flex-shrink-0" size={20} />
              <p className="text-red-700 text-sm font-medium">{error}</p>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && !isAdminMode && (
              <>
                <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 border border-gray-200">
                  <label className="flex items-center gap-2 text-gray-800 font-medium">
                    <GraduationCap size={20} className="text-emerald-600" />
                    Are you a student?
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsStudent(!isStudent)}
                    className={`relative w-14 h-7 rounded-full transition-all duration-300 ${
                      isStudent
                        ? "bg-gradient-to-r from-emerald-500 to-green-500 shadow-lg shadow-emerald-500/50"
                        : "bg-gray-300"
                    }`}
                  >
                    <motion.div
                      animate={{ x: isStudent ? 28 : 2 }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      className="absolute top-1 w-5 h-5 bg-white rounded-full shadow-md"
                    />
                  </button>
                </div>

                <div className="relative">
                  <User size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>

                <div className="relative">
                  <Phone size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="tel"
                    placeholder="Phone Number"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                    className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>

                {isStudent && (
                  <div className="relative">
                    <GraduationCap size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="LRN (Learner Reference Number)"
                      value={formData.lrn}
                      onChange={(e) => setFormData({ ...formData, lrn: e.target.value })}
                      required
                      className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    />
                  </div>
                )}
              </>
            )}

            <div className="relative">
              <Mail size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                placeholder={isAdminMode ? "Admin Email" : "Email"}
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>

            <div className="relative">
              <Lock size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="password"
                placeholder={isAdminMode ? "Admin Password" : "Password"}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading}
              className={`w-full py-4 ${
                isAdminMode
                  ? "bg-gradient-to-r from-red-500 to-orange-500 hover:shadow-red-500/50"
                  : "bg-gradient-to-r from-emerald-500 to-green-500 hover:shadow-emerald-500/50"
              } text-white font-bold rounded-xl hover:shadow-xl transition-all duration-300 disabled:opacity-50 shimmer`}
            >
              {loading ? "Please wait..." : isAdminMode ? "Login as Admin" : isLogin ? "Login" : "Sign Up"}
            </motion.button>
          </form>

          {!isAdminMode && (
            <div className="text-center mt-6">
              <button
                onClick={() => {
                  setIsLogin(!isLogin)
                  setError("")
                }}
                className="text-gray-600 hover:text-emerald-600 transition-colors font-medium"
              >
                {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Login"}
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}
