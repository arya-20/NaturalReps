"use client";

import { useMemo, useState } from "react";
import { WorkoutEntry } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { useSettings } from "@/lib/settings";
import { useSocial } from "@/lib/useSocial";
import { displayWeight } from "@/lib/units";
import { personalBests, weekSummary } from "@/lib/stats";
import ProgressCharts from "@/components/ProgressCharts";
import NutritionHistory from "@/components/NutritionHistory";
import WorkoutHistory from "@/components/WorkoutHistory";
import SettingsScreen from "@/components/SettingsScreen";
import EditProfileSheet from "@/components/EditProfileSheet";
import FriendsSheet, { shareInvite } from "@/components/FriendsSheet";
import VerifyBanner from "@/components/VerifyBanner";
import Avatar from "@/components/Avatar";
import { ChartIcon, HomeIcon, SettingsIcon } from "@/components/icons";

type View = "progress" | "history";
const VIEWS: { id: View; label: string; Icon: typeof ChartIcon }[] = [
  { id: "progress", label: "Progress", Icon: ChartIcon },
  { id: "history", label: "Workouts", Icon: HomeIcon },
];

/** Everything about the user: profile header, then progress / history / nutrition. */
export default function ProfileScreen({
  history,
  onChanged,
  storage,
}: {
  history: WorkoutEntry[];
  onChanged: () => void;
  storage: { remove: (id: string) => Promise<void>; save: (w: WorkoutEntry) => Promise<void> };
}) {
  const { user } = useAuth();
  const { unit } = useSettings();
  const { profile, friends } = useSocial();
  const [view, setView] = useState<View>("progress");
  const [settings, setSettings] = useState(false);
  const [sheet, setSheet] = useState<null | "edit" | "friends">(null);
  const [toast, setToast] = useState("");
  const [showAllBests, setShowAllBests] = useState(false);

  const [now] = useState(() => new Date());
  const streak = useMemo(() => weekSummary(history, now).weekStreak, [history, now]);
  const bests = useMemo(() => personalBests(history), [history]);
  const displayName = profile?.display_name || user?.displayName || user?.email?.split("@")[0] || "You";

  return (
    <div>
      {/* top bar */}
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-[20px] font-semibold">{profile ? `@${profile.username}` : "Profile"}</h1>
        <button onClick={() => setSettings(true)} aria-label="Settings" className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface">
          <SettingsIcon className="h-[18px] w-[18px]" />
        </button>
      </div>

      {/* header: avatar + stats */}
      <div className="flex items-center gap-5">
        <button onClick={() => setSheet("edit")} aria-label="Edit profile photo">
          <Avatar name={displayName} photo={profile?.photo || user?.photoURL} size={84} />
        </button>
        <div className="grid flex-1 grid-cols-3 text-center">
          {[
            [history.length, "Workouts", () => setView("history")],
            [friends.length, "Friends", () => setSheet("friends")],
            [streak, "Wk streak", () => setView("progress")],
          ].map(([n, l, fn]) => (
            <button key={l as string} onClick={fn as () => void} className="py-1">
              <b className="display block text-[22px] leading-tight">{n as number}</b>
              <span className="text-[12px] text-muted">{l as string}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="mt-3 text-[15px] font-semibold">{displayName}</p>
      <p className="text-[13px] text-muted">{user?.email}</p>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button onClick={() => setSheet("edit")} className="h-10 rounded-xl bg-surface-2 text-sm font-semibold">
          {profile ? "Edit profile" : "Set up profile"}
        </button>
        <button
          onClick={async () => {
            if (!profile) return setSheet("edit");
            const m = await shareInvite(profile.username);
            if (m) setToast(m);
          }}
          className="h-10 rounded-xl bg-surface-2 text-sm font-semibold"
        >
          Share profile
        </button>
      </div>
      {toast && <p className="mt-2 text-center text-sm text-muted">{toast}</p>}

      <div className="mt-4">
        <VerifyBanner />
      </div>

      {/* content tabs */}
      <div className="sticky top-0 z-10 -mx-5 mt-5 grid grid-cols-2 border-b border-line bg-bg px-5" role="tablist">
        {VIEWS.map(({ id, label, Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={view === id}
            onClick={() => setView(id)}
            className={`flex items-center justify-center gap-1.5 border-b-2 py-3 text-[13px] font-semibold transition-colors ${
              view === id ? "border-text text-text" : "border-transparent text-muted"
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      <div className="pt-5">
        {view === "progress" && (
          <div className="space-y-7">
            {/* 1. strength trends (graph first) */}
            <section>
              <h2 className="mb-3 text-[17px] font-semibold">Trends</h2>
              <ProgressCharts entries={history} />
            </section>

            {/* 2. personal bests */}
            <section>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="text-[17px] font-semibold">Personal bests</h2>
                <span className="text-[13px] text-muted">{unit}</span>
              </div>
              {bests.length === 0 ? (
                <p className="card p-5 text-sm text-muted">Your best lifts will show up here after your first workout.</p>
              ) : (
                <>
                  <ul className="card">
                    {(showAllBests ? bests : bests.slice(0, 4)).map((b, i) => (
                      <li key={b.exercise} className={`flex items-center justify-between gap-3 px-4 py-3.5 ${i ? "border-t border-line" : ""}`}>
                        <span className="truncate text-[15px]">{b.exercise}</span>
                        <span className="flex-none font-mono text-[15px]">
                          {displayWeight(b.weightKg, unit)} × {b.reps}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {bests.length > 4 && (
                    <button onClick={() => setShowAllBests((x) => !x)} className="mt-2 w-full py-1 text-center text-[13px] font-semibold text-muted">
                      {showAllBests ? "Show less" : `Show all ${bests.length}`}
                    </button>
                  )}
                </>
              )}
            </section>

            {/* 3. nutrition */}
            <NutritionHistory title="Nutrition" />
          </div>
        )}
        {view === "history" && <WorkoutHistory history={history} onChanged={onChanged} storage={storage} />}
      </div>

      {settings && <SettingsScreen history={history} onClose={() => setSettings(false)} />}
      {sheet === "edit" && <EditProfileSheet onClose={() => setSheet(null)} />}
      {sheet === "friends" && <FriendsSheet onClose={() => setSheet(null)} />}
    </div>
  );
}
