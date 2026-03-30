import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? 'AIzaSyAvpLMzY3d5jqCscsP2O5oRe6QK46r9PEU',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? 'llm-hackathon-80f5e.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? 'llm-hackathon-80f5e',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? 'llm-hackathon-80f5e.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '256735838733',
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? '1:256735838733:web:9ca718259a8dbca3a80b44',
}

/** Reuse the default app after Vite HMR; a second initializeApp() throws and blanks the app. */
const app = getApps().length ? getApp() : initializeApp(firebaseConfig)
export const auth = getAuth(app)
