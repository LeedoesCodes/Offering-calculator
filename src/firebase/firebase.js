import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCQbZAwbuvMS9HnGroBrsiNzpZo0i_TenY",
  authDomain: "thewordforeveryonetagum.firebaseapp.com",
  projectId: "thewordforeveryonetagum",
  storageBucket: "thewordforeveryonetagum.firebasestorage.app",
  messagingSenderId: "220750889526",
  appId: "1:220750889526:web:070544ff5d2d64bdc08e97",
  measurementId: "G-2B1KC5YZL2"
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const analytics = typeof window !== "undefined" ? getAnalytics(app) : null;
export const db = getFirestore(app);
export const auth = getAuth(app);
