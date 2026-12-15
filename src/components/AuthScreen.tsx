"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth";

export default function AuthScreen() {
  const { signInGoogle, signInEmail, signUpEmail, resetPassword } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState("");

  async function handleReset() {
    setError("");
    setInfo("");
    if (!email.trim()) {
      setError("Enter your email above, then tap Forgot password.");
      return;
    }
    setBusy(true);
    try {
      await resetPassword(email);
      setInfo("If an account exists for that email, a reset link is on its way.");
    } catch (err) {
      setError(friendly(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleEmail(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") await signInEmail(email, password);
      else await signUpEmail(email, password);
    } catch (err) {
      setError(friendly(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setError("");
    setBusy(true);
    try {
      await signInGoogle();
    } catch (err) {
      setError(friendly(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+2rem)] pt-[calc(env(safe-area-inset-top)+2rem)]">
      {/* brand mark */}
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-accent text-on-accent">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
            <rect x="2" y="10" width="3" height="4" rx="1" />
            <rect x="19" y="10" width="3" height="4" rx="1" />
            <rect x="5" y="7" width="3" height="10" rx="1" />
            <rect x="16" y="7" width="3" height="10" rx="1" />
            <rect x="8" y="11" width="8" height="2" rx="1" />
          </svg>
        </span>
        <span className="text-[15px] font-semibold tracking-tight">NaturalReps</span>
      </div>

      {/* hero */}
      <div className="flex flex-1 flex-col justify-center py-10">
        <p className="eyebrow mb-3">Voice workout log</p>
        <h1 className="display text-[44px] leading-[1.02]">
          Log lifts the way <span className="text-accent">you talk.</span>
        </h1>
        <p className="mt-4 max-w-xs text-[15px] leading-relaxed text-muted">
          Say or type your session. We turn it into clean sets, reps and progress.
        </p>
      </div>

      {/* actions */}
      <div className="space-y-3">
        <button
          onClick={handleGoogle}
          disabled={busy}
          className="flex h-14 w-full items-center justify-center gap-2.5 rounded-[18px] bg-text text-[15px] font-semibold text-bg disabled:opacity-50"
        >
          <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden>
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
            <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z" />
          </svg>
          Continue with Google
        </button>

        <div className="flex items-center gap-3 py-1 text-xs text-muted">
          <span className="h-px flex-1 bg-line" /> or with email <span className="h-px flex-1 bg-line" />
        </div>

        <form onSubmit={handleEmail} className="space-y-2.5">
          <input
            type="email"
            required
            autoComplete="email"
            aria-label="Email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-2xl border border-line bg-surface px-4 py-3.5 text-[15px] outline-none placeholder:text-muted focus:border-accent"
          />
          <input
            type="password"
            required
            minLength={6}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            aria-label="Password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-2xl border border-line bg-surface px-4 py-3.5 text-[15px] outline-none placeholder:text-muted focus:border-accent"
          />
          <button
            type="submit"
            disabled={busy}
            className="h-14 w-full rounded-[18px] bg-accent text-[15px] font-semibold text-on-accent disabled:opacity-50"
          >
            {busy ? "…" : mode === "login" ? "Log in" : "Create account"}
          </button>
        </form>

        {mode === "login" && (
          <button type="button" onClick={handleReset} disabled={busy} className="w-full text-center text-[13px] text-muted hover:text-text">
            Forgot password?
          </button>
        )}
        {error && <p className="text-center text-sm text-fail">{error}</p>}
        {info && <p className="text-center text-sm text-muted" role="status">{info}</p>}

        <button
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setError("");
          }}
          className="w-full pt-1 text-center text-[13px] text-muted hover:text-text"
        >
          {mode === "login" ? (
            <>New here? <span className="font-semibold text-text">Create an account</span></>
          ) : (
            <>Already have an account? <span className="font-semibold text-text">Log in</span></>
          )}
        </button>
      </div>
    </div>
  );
}

function friendly(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
      return "Incorrect email or password.";
    case "auth/user-not-found":
      return "No account with that email.";
    case "auth/email-already-in-use":
      return "That email is already registered.";
    case "auth/invalid-email":
      return "That email address doesn't look right.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a minute and try again.";
    case "auth/weak-password":
      return "Password must be at least 6 characters.";
    case "auth/popup-closed-by-user":
      return "Sign-in cancelled.";
    case "auth/popup-blocked":
      return "Popup blocked — allow popups and try again.";
    case "auth/unauthorized-domain":
      return "This domain isn't authorized in Firebase (Auth → Settings → Authorized domains).";
    case "auth/operation-not-allowed":
      return "Google sign-in isn't enabled in Firebase (Auth → Sign-in method).";
    default:
      return code ? `Sign-in error: ${code}` : "Something went wrong. Please try again.";
  }
}
