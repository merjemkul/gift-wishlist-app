// Import the functions you need from the SDKs you need
import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyA4QCCYADgEEXKlTuwKrfe6T-8JPa2m9nY",
  authDomain: "gift-wishlist-app-d56c2.firebaseapp.com",
  projectId: "gift-wishlist-app-d56c2",
  storageBucket: "gift-wishlist-app-d56c2.firebasestorage.app",
  messagingSenderId: "932684357412",
  appId: "1:932684357412:web:6afedbf190cc2057c65db1"
};

// Avoid re-initializing if app is already initialized
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);