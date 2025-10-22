import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getDatabase } from "firebase/database";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCus9nrkLmM9wSvSMzv4CS5Vujz-2oBMcg",
  authDomain: "doorcarts.firebaseapp.com",
  databaseURL: "https://doorcarts-default-rtdb.firebaseio.com",
  projectId: "doorcarts",
  storageBucket: "doorcarts.firebasestorage.app",
  messagingSenderId: "547667361835",
  appId: "1:547667361835:web:ff94efae700c058ff3aa6e",
  measurementId: "G-4EXCDH4NFR"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Analytics (optional)
getAnalytics(app);

// ✅ Initialize and export
export const auth = getAuth(app);       // 🔹 Fix: Export auth
export const database = getDatabase(app);
export const storage = getStorage(app);

export default app;
