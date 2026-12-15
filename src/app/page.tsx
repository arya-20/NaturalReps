"use client";

import { useCallback, useEffect, useState } from "react";
import { WorkoutEntry } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { useStorage } from "@/lib/useStorage";
import BottomNav, { Tab } from "@/components/BottomNav";
import HomeScreen from "@/components/HomeScreen";
import SessionScreen from "@/components/SessionScreen";
import { useActiveSession } from "@/lib/session";
import { useSettings } from "@/lib/settings";
import { loadUserVocab } from "@/lib/userVocab";
import ProfileScreen from "@/components/ProfileScreen";
import NutritionScreen from "@/components/NutritionScreen";
import FriendsScreen from "@/components/FriendsScreen";
import AuthScreen from "@/components/AuthScreen";
import VerifyEmailScreen from "@/components/VerifyEmailScreen";

/** First name (from display name or email) and initials for the greeting/avatar. */
function identity(displayName?: string | null, email?: string | null) {
  const source = displayName?.trim() || email?.split("@")[0] || "";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const first = parts[0] ? parts[0][0].toUpperCase() + parts[0].slice(1).toLowerCase() : undefined;
  const initials = (parts.slice(0, 2).map((p) => p[0]).join("") || "•").toUpperCase();
  return { first, initials };
}

export default function Home() {
  const { user, loading, signOut, needsVerification } = useAuth();
  const storage = useStorage();
  const { unit } = useSettings();
  loadUserVocab();
  const live = useActiveSession(unit);
  // invite links: /?add=username opens Friends with the name filled in
  const [inviteFrom] = useState(() =>
    typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("add")
  );
  const [tab, setTab] = useState<Tab>(() => (live.session ? "post" : inviteFrom ? "friends" : "home"));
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
  if (needsVerification) return <VerifyEmailScreen />;

  const { first, initials } = identity(user.displayName, user.email);

  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <main className="flex-1 px-5 pb-48 pt-[calc(env(safe-area-inset-top)+1rem)]">
        {tab === "home" && (
          <HomeScreen
            history={history}
            onChanged={refresh}
            storage={storage}
            name={first}
            initials={initials}
          />
        )}
        {tab === "post" && live.session && (
          <SessionScreen
            api={live}
            save={storage.save}
            onMinimise={() => setTab("home")}
            onFinished={() => {
              refresh();
              setTab("home");
            }}
          />
        )}
        {tab === "nutrition" && <NutritionScreen />}
        {tab === "friends" && <FriendsScreen initialAdd={inviteFrom} />}
        {tab === "profile" && (
          <ProfileScreen history={history} email={user.email} onSignOut={() => signOut()} />
        )}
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
  );
}
