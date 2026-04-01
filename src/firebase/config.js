import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCQbZAwbuvMS9HnGroBrsiNzpZo0i_TenY",
  authDomain: "thewordforeveryonetagum.firebaseapp.com",
  projectId: "thewordforeveryonetagum",
  storageBucket: "thewordforeveryonetagum.firebasestorage.app",
  messagingSenderId: "220750889526",
  appId: "1:220750889526:web:070544ff5d2d64bdc08e97",
  measurementId: "G-2B1KC5YZL2"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
