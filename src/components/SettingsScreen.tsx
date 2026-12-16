"use client";

import { useState } from "react";
import Link from "next/link";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth";
import { useSettings } from "@/lib/settings";
import { useSocial } from "@/lib/useSocial";
import { setSharing } from "@/lib/social";
import { useNutrition } from "@/lib/nutrition";
import { exportVocab, learnedCount, listCustomExercises, removeCustomExercise, resetLearned } from "@/lib/userVocab";
import { WorkoutEntry } from "@/lib/types";
import { APP_VERSION, SUPPORT_EMAIL } from "@/lib/app";
import { Segmented } from "@/components/ProgressCharts";
import { GoalsSheet } from "@/components/NutritionScreen";
import FriendsSheet, { BottomSheet } from "@/components/FriendsSheet";
import EditProfileSheet from "@/components/EditProfileSheet";
import { ChevronDownIcon, CloseIcon, TrashIcon } from "@/components/icons";

const REST_OPTIONS = [0, 60, 90, 120, 180] as const;
const VOICES: [string, string][] = [
  ["en-GB", "English (UK)"],
  ["en-US", "English (US)"],
  ["en-AU", "English (Australia)"],
  ["en-IE", "English (Ireland)"],
  ["en-IN", "English (India)"],
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-6">
      <h2 className="eyebrow mb-2 px-1">{title}</h2>
      <div className="card divide-y divide-line overflow-hidden">{children}</div>
    </section>
  );
}

function Row({
  label,
  hint,
  value,
  onClick,
  danger,
  children,
}: {
  label: string;
  hint?: string;
  value?: React.ReactNode;
  onClick?: () => void;
  danger?: boolean;
  children?: React.ReactNode;
}) {
  const inner = (
    <>
      <span className="min-w-0 flex-1">
        <span className={`block text-[15px] ${danger ? "text-fail" : ""}`}>{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-muted">{hint}</span>}
      </span>
      {value != null && <span className="max-w-[55%] truncate text-sm text-muted">{value}</span>}
      {children}
      {onClick && !children && <ChevronDownIcon className="h-4 w-4 flex-none -rotate-90 text-muted" />}
    </>
  );
  return onClick ? (
    <button onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
      {inner}
    </button>
  ) : (
    <div className="flex items-center gap-3 px-4 py-3.5">{inner}</div>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-7 w-12 flex-none rounded-full transition-colors ${on ? "bg-accent" : "bg-surface-2 ring-1 ring-line"}`}
    >
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-[left] ${on ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

export default function SettingsScreen({
  onClose,
  history,
}: {
  onClose: () => void;
  history: WorkoutEntry[];
}) {
  const { user, needsVerification, resetPassword, signOut } = useAuth();
  const prefs = useSettings();
  const { profile } = useSocial();
  const nutrition = useNutrition(new Date());
  const [sheet, setSheet] = useState<null | "profile" | "goals" | "friends" | "exercises" | "delete" | "signout">(null);
  const [note, setNote] = useState("");
  const isPassword = !!user?.providerData.some((p) => p.providerId === "password");

  async function changePassword() {
    if (!user?.email) return;
    await resetPassword(user.email);
    setNote(`Password reset link sent to ${user.email}.`);
  }

  async function exportData() {
    setNote("Preparing your data…");
    try {
      const nutritionDocs = user
        ? (await getDocs(collection(db, "users", user.uid, "nutrition"))).docs.map((d) => d.data())
        : [];
      const local = Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith("naturalreps-")).map((k) => [k, localStorage.getItem(k)]));
      const data = {
        exported_at: new Date().toISOString(),
        account: { email: user?.email, uid: user?.uid },
        profile: profile ?? null,
        workouts: history,
        nutrition: nutritionDocs,
        nutrition_settings: nutrition.meta,
        custom_vocabulary: exportVocab(),
        device_settings: local,
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `naturalreps-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
      setNote("Export downloaded.");
    } catch {
      setNote("Couldn't export — check your connection and try again.");
    }
  }

  return (
    <div className="fixed inset-0 z-40 mx-auto max-w-[430px] overflow-y-auto bg-bg" role="dialog" aria-modal="true" aria-label="Settings">
      <div className="px-5 pb-16 pt-[calc(env(safe-area-inset-top)+1rem)]">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="display text-[30px]">Settings</h1>
          <button onClick={onClose} aria-label="Close settings" className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface">
            <CloseIcon className="h-[18px] w-[18px]" />
          </button>
        </div>

        {note && (
          <p className="mb-4 rounded-2xl bg-surface px-4 py-3 text-sm text-muted" role="status">
            {note}
          </p>
        )}

        <Section title="Account">
          <Row label="Edit profile" hint="Photo, name, username" onClick={() => setSheet("profile")} />
          <Row label="Email" value={user?.email ?? "—"}>
            <span className={`chip ${needsVerification ? "" : "chip-accent"}`}>{needsVerification ? "Unverified" : "Verified"}</span>
          </Row>
          {isPassword && <Row label="Change password" hint="We'll email you a secure link" onClick={changePassword} />}
          <Row label="Sign in method" value={isPassword ? "Email & password" : "Google"} />
        </Section>

        <Section title="Training">
          <Row label="Units">
            <Segmented options={["kg", "lb"] as const} value={prefs.unit} onChange={prefs.setUnit} />
          </Row>
          <Row label="Rest timer alert" hint="Vibrate when your rest reaches this">
            <select
              value={prefs.restTarget}
              onChange={(e) => prefs.setPrefs({ restTarget: Number(e.target.value) })}
              aria-label="Rest timer alert"
              className="rounded-xl border border-line bg-surface-2 px-2.5 py-1.5 text-sm outline-none"
            >
              {REST_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s === 0 ? "Off" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`}
                </option>
              ))}
            </select>
          </Row>
          <Row label="Voice language">
            <select
              value={prefs.voiceLang}
              onChange={(e) => prefs.setPrefs({ voiceLang: e.target.value })}
              aria-label="Voice language"
              className="max-w-[150px] rounded-xl border border-line bg-surface-2 px-2.5 py-1.5 text-sm outline-none"
            >
              {VOICES.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Row>
          <Row label="Log straight after speaking" hint="Off: what you said waits in the box so you can check it">
            <Toggle on={prefs.autoSendVoice} onChange={(v) => prefs.setPrefs({ autoSendVoice: v })} label="Log straight after speaking" />
          </Row>
          <Row label="Keep screen on during workouts">
            <Toggle on={prefs.keepAwake} onChange={(v) => prefs.setPrefs({ keepAwake: v })} label="Keep screen on" />
          </Row>
          <Row label="My exercises" hint="Custom exercises and learned names" onClick={() => setSheet("exercises")} />
        </Section>

        <Section title="Nutrition">
          <Row
            label="Daily goals"
            value={`${nutrition.meta.goals.protein_g} g · ${nutrition.meta.goals.water_ml / 1000} L`}
            onClick={() => setSheet("goals")}
          />
        </Section>

        <Section title="Friends & privacy">
          <Row label="Friends and requests" onClick={() => setSheet("friends")} />
          <Row label="Share my workouts with friends" hint={profile ? "New workouts only. Notes stay private." : "Choose a username first"}>
            <Toggle on={!!profile?.share} onChange={(v) => profile && user && setSharing(user.uid, v)} label="Share workouts" />
          </Row>
        </Section>

        <Section title="Your data">
          <Row label="Export my data" hint="Download everything as a JSON file" onClick={exportData} />
          <Row label="Sign out" onClick={() => setSheet("signout")} />
          <Row label="Delete account" hint="Permanently delete your account and data" danger onClick={() => setSheet("delete")} />
        </Section>

        <Section title="About">
          <Link href="/privacy" className="flex items-center justify-between px-4 py-3.5 text-[15px]">
            Privacy policy <ChevronDownIcon className="h-4 w-4 -rotate-90 text-muted" />
          </Link>
          <Link href="/terms" className="flex items-center justify-between px-4 py-3.5 text-[15px]">
            Terms of use <ChevronDownIcon className="h-4 w-4 -rotate-90 text-muted" />
          </Link>
          <a href={`mailto:${SUPPORT_EMAIL}?subject=NaturalReps%20feedback`} className="flex items-center justify-between px-4 py-3.5 text-[15px]">
            Send feedback <ChevronDownIcon className="h-4 w-4 -rotate-90 text-muted" />
          </a>
          <Row label="Version" value={APP_VERSION} />
        </Section>
      </div>

      {sheet === "profile" && <EditProfileSheet onClose={() => setSheet(null)} />}
      {sheet === "goals" && <GoalsSheet meta={nutrition.meta} onSave={nutrition.saveMeta} onClose={() => setSheet(null)} />}
      {sheet === "friends" && <FriendsSheet onClose={() => setSheet(null)} />}
      {sheet === "exercises" && <MyExercisesSheet onClose={() => setSheet(null)} />}
      {sheet === "signout" && (
        <BottomSheet title="Sign out?" onClose={() => setSheet(null)}>
          <p className="text-sm text-muted">
            You&apos;ll need to sign in again to see your workouts. Everything saved to your account stays safe.
          </p>
          {typeof window !== "undefined" && localStorage.getItem("naturalreps-session-v1") && (
            <p className="mt-3 rounded-xl bg-warn/10 px-3 py-2.5 text-sm text-warn">You have a workout in progress. Finish it first or it stays unsaved on this device.</p>
          )}
          <button onClick={() => signOut()} className="mt-5 h-12 w-full rounded-2xl bg-fail text-[15px] font-semibold text-white">
            Sign out
          </button>
          <button onClick={() => setSheet(null)} className="mt-2.5 h-12 w-full rounded-2xl border border-line text-[15px] font-semibold">
            Cancel
          </button>
        </BottomSheet>
      )}
      {sheet === "delete" && (
        <BottomSheet title="Delete account" onClose={() => setSheet(null)}>
          <DeleteAccount />
        </BottomSheet>
      )}
    </div>
  );
}

function MyExercisesSheet({ onClose }: { onClose: () => void }) {
  const [custom, setCustom] = useState(listCustomExercises);
  const [learned, setLearned] = useState(learnedCount);
  return (
    <BottomSheet title="My exercises" onClose={onClose}>
      <p className="mb-3 text-sm text-muted">Add new ones from the exercise picker during a workout.</p>
      {custom.length === 0 ? (
        <p className="rounded-2xl bg-surface-2 p-4 text-sm text-muted">No custom exercises yet.</p>
      ) : (
        <ul className="divide-y divide-line rounded-2xl bg-surface-2">
          {custom.map((e) => (
            <li key={e.name} className="flex items-center justify-between px-4 py-3 text-[15px]">
              {e.name}
              <button
                onClick={() => {
                  removeCustomExercise(e.name);
                  setCustom(listCustomExercises());
                }}
                aria-label={`Remove ${e.name}`}
                className="text-muted hover:text-fail"
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex items-center justify-between rounded-2xl bg-surface-2 px-4 py-3">
        <span className="text-[15px]">
          Learned names <span className="text-muted">({learned})</span>
        </span>
        <button
          disabled={!learned}
          onClick={() => {
            resetLearned();
            setLearned(0);
          }}
          className="text-sm font-semibold text-fail disabled:opacity-40"
        >
          Reset
        </button>
      </div>
    </BottomSheet>
  );
}

export function DeleteAccount() {
  const { user, deleteAccount } = useAuth();
  const [confirm, setConfirm] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isPassword = !!user?.providerData.some((p) => p.providerId === "password");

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
    <div>
      <p className="text-sm text-muted">
        This permanently deletes your account, every workout, all nutrition data, your profile and friends — from the cloud and this
        device. It can&apos;t be undone. Consider exporting your data first.
      </p>
      {isPassword && (
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Your password"
          aria-label="Password"
          className="mt-4 w-full rounded-xl border border-line bg-surface-2 px-3.5 py-3 text-[15px] outline-none focus:border-fail"
        />
      )}
      <input
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        placeholder="Type DELETE to confirm"
        aria-label="Type DELETE to confirm"
        autoCapitalize="characters"
        className="mt-2 w-full rounded-xl border border-line bg-surface-2 px-3.5 py-3 text-[15px] outline-none focus:border-fail"
      />
      {error && <p className="mt-2 text-sm text-fail">{error}</p>}
      <button
        onClick={run}
        disabled={busy || confirm.trim() !== "DELETE" || (isPassword && !password)}
        className="mt-4 h-12 w-full rounded-2xl bg-fail text-[15px] font-semibold text-white disabled:opacity-40"
      >
        {busy ? "Deleting…" : "Delete my account forever"}
      </button>
    </div>
  );
}
