import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, type Auth } from "firebase/auth";
import { getMessaging, type Messaging } from "firebase/messaging";

const firebaseConfig = {
  apiKey: "AIzaSyB8jTXfR8ffhk5Qq6gyW289RIXc3kSBJ38",
  authDomain: "shubh-1b4cf.firebaseapp.com",
  projectId: "shubh-1b4cf",
  storageBucket: "shubh-1b4cf.firebasestorage.app",
  messagingSenderId: "810700696196",
  appId: "1:810700696196:web:62443adc1a0c4742ca30d1",
  measurementId: "G-BQ1FT9Q4ZJ",
};

let app: FirebaseApp;
let auth: Auth;
let messaging: Messaging | null = null;
const googleProvider = new GoogleAuthProvider();

if (!getApps().length) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  if (typeof window !== "undefined") {
    try {
      messaging = getMessaging(app);
    } catch {
      messaging = null;
    }
  }
} else {
  app = getApps()[0] as FirebaseApp;
  auth = getAuth(app);
  if (typeof window !== "undefined") {
    try {
      messaging = getMessaging(app);
    } catch {
      messaging = null;
    }
  }
}

export { app, auth, messaging, googleProvider };
export default app;
