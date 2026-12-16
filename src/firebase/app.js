import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Firebase web config is public by design; access is enforced by security rules.
const firebaseConfig = {
  apiKey: "AIzaSyByB2wX-YiwV2vBoxS_T4uasWUVmXE4ZbM",
  authDomain: "learnwords-f4895.firebaseapp.com",
  projectId: "learnwords-f4895",
  storageBucket: "learnwords-f4895.appspot.com",
  messagingSenderId: "347601364219",
  appId: "1:347601364219:web:e1a64634dffc48db6c3c5e",
  measurementId: "G-3K41KD86ZW",
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
