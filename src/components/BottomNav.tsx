"use client";

import { useEffect, useState } from "react";
import { ChartIcon, DropIcon, HomeIcon, PlusIcon, UsersIcon } from "@/components/icons";
import { formatElapsed } from "@/lib/session";

export type Tab = "home" | "post" | "nutrition" | "friends" | "profile";

const tabs: { id: Exclude<Tab, "post">; label: string; Icon: typeof HomeIcon }[] = [
  { id: "home", label: "Home", Icon: HomeIcon },
  { id: "nutrition", label: "Nutrition", Icon: DropIcon },
  { id: "friends", label: "Friends", Icon: UsersIcon },
  { id: "profile", label: "Progress", Icon: ChartIcon },
];

/** Floating dock: solid pill for tabs + a separate accent "log" button. */
export default function BottomNav({
  active,
  onChange,
  liveSince,
  liveCurrent,
}: {
  active: Tab;
  onChange: (t: Tab) => void;
  /** ISO start time of a running session (shows the resume pill). */
  liveSince: string | null;
  liveCurrent: string | null;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!liveSince) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [liveSince]);

  return (
    <>
      {/* fade content out beneath the dock */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto h-44 max-w-[430px] bg-gradient-to-t from-bg from-45% to-transparent"
      />
      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[430px] pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        {liveSince && (
          <button
            onClick={() => onChange("post")}
            className="mx-auto mb-3 flex items-center gap-2.5 rounded-full border border-accent/40 bg-surface py-2 pl-3 pr-4 text-sm shadow-[0_8px_24px_rgba(0,0,0,0.4)]"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
            <span className="font-mono font-semibold tabular-nums">{formatElapsed(now - new Date(liveSince).getTime())}</span>
            <span className="max-w-[160px] truncate text-muted">{liveCurrent ?? "Live session"}</span>
            <span className="font-semibold text-accent">Resume</span>
          </button>
        )}
        <nav aria-label="Main" className="flex items-center justify-center gap-3">
          <div className="flex gap-1 rounded-full border border-white/[0.08] bg-nav p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.35)]">
            {tabs.map(({ id, label, Icon }) => {
              const isActive = active === id;
              return (
                <button
                  key={id}
                  onClick={() => onChange(id)}
                  aria-label={label}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex h-12 items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition-all duration-200 ${
                    isActive ? "bg-white/10 text-white" : "text-white/50 hover:text-white/80"
                  }`}
                >
                  <Icon className="h-[21px] w-[21px]" />
                  {isActive && <span>{label}</span>}
                </button>
              );
            })}
          </div>
          <button
            onClick={() => onChange("post")}
            aria-label={liveSince ? "Resume session" : "Start a workout"}
            className="grid h-[60px] w-[60px] place-items-center rounded-full bg-accent text-on-accent shadow-[0_12px_30px_rgba(0,0,0,0.35),0_0_0_6px_rgba(200,255,46,0.18)] transition-transform active:scale-95"
          >
            <PlusIcon className="h-[26px] w-[26px]" strokeWidth={2.4} />
          </button>
        </nav>
      </div>
    </>
  );
}
