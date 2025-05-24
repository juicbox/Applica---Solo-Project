import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from "firebase/app";
import { getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from "firebase/firestore";
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyAuuQEKjv1A3azcLWeKrezS7GZVFb89KpE",
  authDomain: "applica-3b715.firebaseapp.com",
  projectId: "applica-3b715",
  storageBucket: "applica-3b715.appspot.com",
  messagingSenderId: "55651422091",
  appId: "1:55651422091:web:e8980aa9eaf8cd03ba698e",
  measurementId: "G-BHSVDHMM57"
};

const app = initializeApp(firebaseConfig);
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage)
});
const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage };

