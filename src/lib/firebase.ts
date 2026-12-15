import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { getAuth } from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Avoid re-initialising during Next.js hot reload / multiple imports.
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// App Check: proves requests come from this app, not scripts/bots using the
// public Firebase config. Only active once a reCAPTCHA Enterprise site key is set.
const appCheckKey = process.env.NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_KEY;
if (typeof window !== "undefined" && appCheckKey) {
  try {
    if (location.hostname === "localhost") {
      // prints a debug token in the console to register in Firebase → App Check
      (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(appCheckKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch {
    // already initialised (hot reload)
  }
}

export const auth = getAuth(app);
// Offline-first: keep a copy of the user's data on the device and queue writes
// until there's signal (gyms often have none). Falls back to the default
// in-memory cache where IndexedDB isn't available (e.g. server prerender).
function makeDb(): Firestore {
  if (typeof window === "undefined") return getFirestore(app);
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch {
    return getFirestore(app); // already initialised (hot reload)
  }
}

export const db = makeDb();
export default app;
