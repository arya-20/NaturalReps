"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth";

/** Shown to email/password accounts until they click the link we emailed them. */
export default function VerifyEmailScreen() {
  const { user, sendVerification, refreshVerification, signOut } = useAuth();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function check() {
    setBusy(true);
    setMsg("");
    try {
      const ok = await refreshVerification();
      if (!ok) setMsg("Not verified yet. Tap the link in the email, then try again.");
    } catch {
      setMsg("Couldn't check right now. Are you online?");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    setMsg("");
    try {
      await sendVerification();
      setMsg("Sent. Check your inbox (and spam).");
    } catch (e) {
      const code = (e as { code?: string })?.code;
      setMsg(code === "auth/too-many-requests" ? "Sent recently — wait a minute and try again." : "Couldn't send. Try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col justify-center px-6 pb-[calc(env(safe-area-inset-bottom)+2rem)] pt-[calc(env(safe-area-inset-top)+2rem)]">
      <p className="eyebrow mb-3">One more step</p>
      <h1 className="display text-[40px] leading-[1.05]">Check your email</h1>
      <p className="mt-4 text-[15px] leading-relaxed text-muted">
        We sent a verification link to <span className="text-text">{user?.email}</span>. Tap it, then come back here.
      </p>
      <button
        onClick={check}
        disabled={busy}
        className="mt-8 h-14 w-full rounded-[18px] bg-accent text-[15px] font-semibold text-on-accent disabled:opacity-50"
      >
        I&apos;ve verified
      </button>
      <button onClick={resend} disabled={busy} className="mt-2.5 h-12 w-full rounded-2xl border border-line text-[15px] font-semibold disabled:opacity-50">
        Resend email
      </button>
      {msg && <p className="mt-4 text-center text-sm text-muted" role="status">{msg}</p>}
      <button onClick={() => signOut()} className="mt-6 text-center text-[13px] text-muted hover:text-text">
        Use a different account
      </button>
    </div>
  );
}
