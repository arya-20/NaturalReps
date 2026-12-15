"use client";

import { useMemo, useState } from "react";
import { WorkoutEntry } from "@/lib/types";
import { useSettings } from "@/lib/settings";
import { displayWeight } from "@/lib/units";
import { personalBests } from "@/lib/stats";
import ProgressCharts, { Segmented } from "@/components/ProgressCharts";
import NutritionHistory from "@/components/NutritionHistory";
import { CloseIcon, SettingsIcon } from "@/components/icons";
import { useAuth } from "@/lib/auth";

export default function ProfileScreen({
  history,
  email,
  onSignOut,
}: {
  history: WorkoutEntry[];
  email?: string | null;
  onSignOut: () => void;
}) {
  const { unit } = useSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [view, setView] = useState<"Training" | "Nutrition">("Training");
  const [showAllBests, setShowAllBests] = useState(false);

  const totalSets = history.reduce(
    (acc, w) => acc + w.exercises.reduce((a, e) => a + e.sets.length, 0),
    0
  );
  const uniqueExercises = new Set(history.flatMap((w) => w.exercises.map((e) => e.exercise))).size;
  const bests = useMemo(() => personalBests(history), [history]);

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h1 className="display text-[34px]">Progress</h1>
        <button
          onClick={() => setSettingsOpen(true)}
          aria-label="Settings"
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface"
        >
          <SettingsIcon className="h-[18px] w-[18px]" />
        </button>
      </div>

      <div className="mb-4 grid grid-cols-2 rounded-2xl border border-line bg-surface p-1" role="tablist">
        {(["Training", "Nutrition"] as const).map((v) => (
          <button
            key={v}
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={`h-10 rounded-xl text-sm font-semibold transition-colors ${view === v ? "bg-text text-bg" : "text-muted"}`}
          >
            {v}
          </button>
        ))}
      </div>

      {view === "Training" ? (
        <>
          <p className="mb-3 text-[13px] text-muted">
            {history.length} sessions · {totalSets} sets · {uniqueExercises} lifts
          </p>
          <ProgressCharts entries={history} />

          {bests.length > 0 && (
            <>
              <div className="mb-3 mt-7 flex items-baseline justify-between">
                <h2 className="text-[17px] font-semibold">Personal bests</h2>
                <span className="text-[13px] text-muted">{unit}</span>
              </div>
              <ul className="card">
                {(showAllBests ? bests : bests.slice(0, 4)).map((b, i) => (
                  <li
                    key={b.exercise}
                    className={`flex items-center justify-between gap-3 px-4 py-3.5 ${i ? "border-t border-line" : ""}`}
                  >
                    <span className="truncate text-[15px]">{b.exercise}</span>
                    <span className="flex-none font-mono text-[15px]">
                      {displayWeight(b.weightKg, unit)} × {b.reps}
                    </span>
                  </li>
                ))}
              </ul>
              {bests.length > 4 && (
                <button onClick={() => setShowAllBests((x) => !x)} className="mt-2 w-full py-2 text-center text-[13px] font-semibold text-muted">
                  {showAllBests ? "Show less" : `Show all ${bests.length}`}
                </button>
              )}
            </>
          )}
        </>
      ) : (
        <NutritionHistory />
      )}

      {settingsOpen && (
        <SettingsSheet email={email} onSignOut={onSignOut} onClose={() => setSettingsOpen(false)} />
      )}
    </div>
  );
}


function SettingsSheet({
  email,
  onSignOut,
  onClose,
}: {
  email?: string | null;
  onSignOut: () => void;
  onClose: () => void;
}) {
  const { unit, setUnit } = useSettings();
  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px]" role="dialog" aria-modal="true" aria-label="Settings">
      <button aria-label="Close settings" onClick={onClose} className="absolute inset-0 bg-black/60" />
      <div
        className="absolute inset-x-0 bottom-0 max-h-[90dvh] overflow-y-auto rounded-t-[28px] border-t border-line bg-surface px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-3"
        style={{ animation: "sheet-in 220ms cubic-bezier(.2,.8,.2,1)" }}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Settings</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full bg-surface-2">
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="card divide-y divide-line bg-surface-2">
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="text-[15px]">Units</span>
            <Segmented options={["kg", "lb"] as const} value={unit} onChange={setUnit} />
          </div>
          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <span className="text-[15px]">Account</span>
            <span className="truncate text-sm text-muted">{email ?? "Signed in"}</span>
          </div>
        </div>

        <button
          onClick={onSignOut}
          className="mt-4 h-12 w-full rounded-2xl border border-line text-[15px] font-semibold"
        >
          Sign out
        </button>
        <DeleteAccount />
      </div>
    </div>
  );
}

function DeleteAccount() {
  const { user, deleteAccount } = useAuth();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isPassword = !!user?.providerData.some((p) => p.providerId === "password");

  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="mt-2 h-11 w-full text-sm font-semibold text-fail">
        Delete account
      </button>
    );

  async function run() {
    setBusy(true);
    setError("");
    try {
      await deleteAccount(isPassword ? password : undefined);
    } catch (e) {
      const code = (e as { code?: string })?.code ?? "";
      setError(
        code === "auth/wrong-password" || code === "auth/invalid-credential"
          ? "Wrong password."
          : code === "auth/popup-closed-by-user"
          ? "Sign-in cancelled."
          : code === "auth/network-request-failed"
          ? "You need to be online to delete your account."
          : "Couldn't delete the account. Try again."
      );
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 rounded-2xl border border-fail/30 bg-fail/10 p-4">
      <p className="text-[15px] font-semibold text-fail">Delete account permanently?</p>
      <p className="mt-1 text-sm text-muted">
        This deletes your account, every workout and all nutrition data, from the cloud and this device. It can&apos;t be undone.
      </p>
      {isPassword && (
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Your password"
          aria-label="Password"
          className="mt-3 w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-[15px] outline-none focus:border-fail"
        />
      )}
      <input
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        placeholder="Type DELETE to confirm"
        aria-label="Type DELETE to confirm"
        autoCapitalize="characters"
        className="mt-2 w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-[15px] outline-none focus:border-fail"
      />
      {error && <p className="mt-2 text-sm text-fail">{error}</p>}
      <div className="mt-3 flex gap-2">
        <button onClick={() => setOpen(false)} disabled={busy} className="h-11 flex-1 rounded-xl border border-line text-sm font-semibold">
          Cancel
        </button>
        <button
          onClick={run}
          disabled={busy || confirm.trim() !== "DELETE" || (isPassword && !password)}
          className="h-11 flex-1 rounded-xl bg-fail text-sm font-semibold text-white disabled:opacity-40"
        >
          {busy ? "Deleting…" : "Delete forever"}
        </button>
      </div>
    </div>
  );
}
