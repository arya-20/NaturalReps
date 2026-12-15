"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth";

/** Shown on Profile for email accounts that haven't verified yet. */
export default function VerifyBanner() {
  const { user, needsVerification, sendVerification, refreshVerification } = useAuth();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  if (!needsVerification) return null;

  async function run(fn: () => Promise<unknown>, ok: string, fail: string) {
    setBusy(true);
    setMsg("");
    try {
      const r = await fn();
      setMsg(r === false ? "Not verified yet — tap the link in the email first." : ok);
    } catch (e) {
      setMsg((e as { code?: string })?.code === "auth/too-many-requests" ? "Sent recently — wait a minute." : fail);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-warn/30 bg-warn/10 p-4" role="status">
      <p className="text-[15px] font-semibold text-warn">Verify your email</p>
      <p className="mt-1 text-sm text-muted">
        We sent a link to <span className="text-text">{user?.email}</span>. Verify to add friends and share workouts.
      </p>
      <div className="mt-3 flex gap-2">
        <button
          disabled={busy}
          onClick={() => run(refreshVerification, "Verified — thanks!", "Couldn't check. Are you online?")}
          className="h-10 flex-1 rounded-xl bg-text text-sm font-semibold text-bg disabled:opacity-50"
        >
          I&apos;ve verified
        </button>
        <button
          disabled={busy}
          onClick={() => run(sendVerification, "Sent — check your inbox and spam.", "Couldn't send. Try again shortly.")}
          className="h-10 flex-1 rounded-xl border border-line text-sm font-semibold disabled:opacity-50"
        >
          Resend email
        </button>
      </div>
      {msg && <p className="mt-2 text-sm text-muted">{msg}</p>}
    </section>
  );
}
