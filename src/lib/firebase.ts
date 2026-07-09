import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  projectId: "gen-lang-client-0009413245",
  appId: "1:278038403080:web:a531b3f0e501f6ef34d9bd",
  apiKey: "AIzaSyCKkdn9UrT7OjDbQpiBkZPAyqEbLQLigdE",
  authDomain: "gen-lang-client-0009413245.firebaseapp.com",
  storageBucket: "gen-lang-client-0009413245.firebasestorage.app",
  messagingSenderId: "278038403080"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, "ai-studio-interactiveprofi-ae6a5471-3301-4a29-b856-7bfc2a7e9a6d");
