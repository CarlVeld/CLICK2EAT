import { doc, updateDoc } from "firebase/firestore"
import { db } from "../lib/firebase"

// Helper function to set a user as admin
async function setUserAsAdmin(uid: string) {
  try {
    const userRef = doc(db, "users", uid)
    await updateDoc(userRef, {
      isAdmin: true,
    })
    console.log(`Successfully set user ${uid} as admin!`)
    console.log("Please refresh the page and log in again.")
  } catch (error) {
    console.error("Error setting admin:", error)
    console.log("Please make sure:")
    console.log("1. You are logged in")
    console.log("2. Firestore rules allow this operation")
    console.log("3. The user document exists")
  }
}

// Set your specific user as admin
setUserAsAdmin("HjOvea3fqdeIfgIOHC00nkq5eEO2")
