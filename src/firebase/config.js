// Firebase Configuration
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// TODO: Replace with your Firebase project credentials
const firebaseConfig = {
  apiKey: "AIzaSyBkeKNrZztHhiarE2hG7oYV4-4wUbb-xHI",
  authDomain: "foodgram-90e57.firebaseapp.com",
  projectId: "foodgram-90e57",
  storageBucket: "foodgram-90e57.firebasestorage.app",
  messagingSenderId: "925633525525",
  appId: "1:925633525525:web:cf1b02f71ade73b32b5b1c",
  measurementId: "G-TPX9M61E9K"
};

// Cloudinary Configuration
// Get these from https://cloudinary.com/console
export const CLOUDINARY_CLOUD_NAME = "dyqdotgdf";
export const CLOUDINARY_UPLOAD_PRESET = "DipIt1"; // Create an unsigned upload preset

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

export default app;
