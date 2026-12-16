"use client";

import { useCallback, useEffect, useState } from "react";
import { WorkoutEntry } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { useStorage } from "@/lib/useStorage";
import { useActiveSession } from "@/lib/session";
import { useSettings } from "@/lib/settings";
import { loadUserVocab } from "@/lib/userVocab";
import { SocialProvider } from "@/lib/useSocial";
import BottomNav, { Tab } from "@/components/BottomNav";
import HomeFeed from "@/components/HomeFeed";
import SessionScreen from "@/components/SessionScreen";
import ProfileScreen from "@/components/ProfileScreen";
import NutritionScreen from "@/components/NutritionScreen";
import AuthScreen from "@/components/AuthScreen";

/** First name from display name or email, for the greeting. */
function firstName(displayName?: string | null, email?: string | null) {
  const source = displayName?.trim() || email?.split("@")[0] || "";
  const first = source.split(/[\s._-]+/).filter(Boolean)[0];
  return first ? first[0].toUpperCase() + first.slice(1).toLowerCase() : undefined;
}

export default function Home() {
  const { user, loading } = useAuth();
  const storage = useStorage();
  const { unit } = useSettings();
  loadUserVocab();
  const live = useActiveSession(unit);
  // invite links: /?add=username opens the Friends sheet with the name filled in
  const [inviteFrom] = useState(() =>
    typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("add")
  );
  const [tab, setTab] = useState<Tab>(() => (live.session && !inviteFrom ? "post" : "home"));
  useEffect(() => {
    if (inviteFrom) window.history.replaceState(null, "", "/");
  }, [inviteFrom]);
  const [history, setHistory] = useState<WorkoutEntry[]>([]);

  const refresh = useCallback(() => {
    storage.list().then(setHistory).catch(() => {});
  }, [storage]);

  useEffect(() => {
    if (user) refresh();
  }, [user, refresh]);

  // scroll to top when switching screens
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <span className="h-2 w-2 animate-ping rounded-full bg-accent" aria-label="Loading" />
      </div>
    );
  }

  if (!user) return <AuthScreen />;

  return (
    <SocialProvider>
      <div className="flex min-h-dvh flex-1 flex-col">
        <main className="flex-1 px-5 pb-48 pt-[calc(env(safe-area-inset-top)+1rem)]">
          {tab === "home" && (
            <HomeFeed
              firstName={firstName(user.displayName, user.email)}
              initialAdd={inviteFrom}
              history={history}
              onOpenNutrition={() => setTab("nutrition")}
            />
          )}
          {tab === "post" && live.session && (
            <SessionScreen
              api={live}
              save={storage.save}
              history={history}
              onMinimise={() => setTab("home")}
              onFinished={() => {
                refresh();
                setTab("home");
              }}
            />
          )}
          {tab === "nutrition" && <NutritionScreen />}
          {tab === "profile" && <ProfileScreen history={history} onChanged={refresh} storage={storage} />}
        </main>

        {tab !== "post" && (
          <BottomNav
            active={tab}
            liveSince={live.session?.started_at ?? null}
            liveCurrent={live.session?.current ?? null}
            onChange={(t) => {
              if (t === "post" && !live.session) live.start(); // + starts the session + timer
              setTab(t);
            }}
          />
        )}
      </div>
    </SocialProvider>
  );
}
