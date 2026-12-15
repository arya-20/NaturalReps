"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  EmailAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  deleteUser,
  signOut as fbSignOut,
} from "firebase/auth";
import { collection, getDocs, writeBatch, terminate, clearIndexedDbPersistence } from "firebase/firestore";
import { auth, db } from "./firebase";
import { deleteSocialData } from "./social";

interface AuthState {
  user: User | null;
  loading: boolean;
  /** Email/password accounts must verify their email before saving data. */
  needsVerification: boolean;
  signInGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (email: string, password: string) => Promise<void>;
  sendVerification: () => Promise<void>;
  /** Re-check verification after the user clicks the email link. */
  refreshVerification: () => Promise<boolean>;
  resetPassword: (email: string) => Promise<void>;
  /** Permanently delete the account and all its data. `password` for email accounts. */
  deleteAccount: (password?: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

const isPasswordUser = (u: User) => u.providerData.some((p) => p.providerId === "password");

async function deleteCollection(uid: string, name: string) {
  const snap = await getDocs(collection(db, "users", uid, name));
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}

/** Remove everything this app stored on the device. */
async function wipeDevice() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith("naturalreps-"))
    .forEach((k) => localStorage.removeItem(k));
  await new Promise<void>((res) => {
    const req = indexedDB.deleteDatabase("gym-ai"); // signed-out workout store
    req.onsuccess = req.onerror = req.onblocked = () => res();
  });
  try {
    await terminate(db);
    await clearIndexedDbPersistence(db); // Firestore's offline cache
  } catch {
    // best effort
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [verified, setVerified] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Complete any redirect-based sign-in that was in progress.
    getRedirectResult(auth).catch(() => {});
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setVerified(!u || u.emailVerified || !isPasswordUser(u));
      setLoading(false);
    });
  }, []);

  const signInGoogle = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? "";
      // Popup blocked/closed/unsupported (common in installed PWAs) → redirect.
      if (
        code === "auth/popup-blocked" ||
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request" ||
        code === "auth/operation-not-supported-in-this-environment"
      ) {
        await signInWithRedirect(auth, provider);
        return;
      }
      throw err;
    }
  };

  const signInEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signUpEmail = async (email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await sendEmailVerification(cred.user).catch(() => {});
  };

  const sendVerification = async () => {
    if (auth.currentUser) await sendEmailVerification(auth.currentUser);
  };

  const refreshVerification = async () => {
    const u = auth.currentUser;
    if (!u) return false;
    await u.reload();
    if (u.emailVerified) {
      await u.getIdToken(true); // refresh token so security rules see email_verified
      setVerified(true);
    }
    return u.emailVerified;
  };

  // Always resolves the same way whether or not the account exists (no email enumeration).
  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      const code = (err as { code?: string })?.code ?? "";
      if (code === "auth/invalid-email" || code === "auth/missing-email") throw err;
    }
  };

  const deleteAccount = async (password?: string) => {
    const u = auth.currentUser;
    if (!u) return;
    // Firebase requires a recent sign-in to delete an account.
    if (isPasswordUser(u)) {
      if (!password) throw Object.assign(new Error("Password required"), { code: "auth/missing-password" });
      await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email ?? "", password));
    } else {
      await reauthenticateWithPopup(u, new GoogleAuthProvider());
    }
    const uid = u.uid;
    await deleteSocialData(uid).catch((e) => console.error("Social cleanup failed:", e));
    await deleteCollection(uid, "workouts");
    await deleteCollection(uid, "nutrition");
    await deleteCollection(uid, "meta");
    await deleteUser(u);
    await wipeDevice();
    location.replace("/");
  };

  const signOut = async () => {
    await fbSignOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        needsVerification: !!user && !verified,
        signInGoogle,
        signInEmail,
        signUpEmail,
        sendVerification,
        refreshVerification,
        resetPassword,
        deleteAccount,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
