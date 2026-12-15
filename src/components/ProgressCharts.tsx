"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { WorkoutEntry } from "@/lib/types";
import { displayWeight } from "@/lib/units";
import { useSettings } from "@/lib/settings";
import { exerciseSeries } from "@/lib/stats";
import { ChevronDownIcon } from "@/components/icons";

const RANGES = [
  { id: "1M", days: 30 },
  { id: "3M", days: 90 },
  { id: "1Y", days: 365 },
  { id: "All", days: null },
] as const;
type RangeId = (typeof RANGES)[number]["id"];

const METRICS = [
  { id: "e1rm", label: "Estimated 1RM" },
  { id: "volume", label: "Volume" },
] as const;
type Metric = (typeof METRICS)[number]["id"];

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
function subscribeReducedMotion(cb: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export default function ProgressCharts({ entries }: { entries: WorkoutEntry[] }) {
  const { unit } = useSettings();
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false
  );

  // exercises ordered by how often they're trained
  const exercises = useMemo(() => {
    const count = new Map<string, number>();
    entries.forEach((e) => e.exercises.forEach((ex) => count.set(ex.exercise, (count.get(ex.exercise) ?? 0) + 1)));
    return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n);
  }, [entries]);

  const [selected, setSelected] = useState("");
  const [range, setRange] = useState<RangeId>("3M");
  const [metric, setMetric] = useState<Metric>("e1rm");
  const active = exercises.includes(selected) ? selected : exercises[0] ?? "";

  const [now] = useState(() => Date.now());
  const data = useMemo(() => {
    if (!active) return [];
    const days = RANGES.find((r) => r.id === range)?.days ?? null;
    const since = days == null ? undefined : now - days * 86_400_000;
    return exerciseSeries(entries, active, since).map((p) => ({
      date: p.date,
      value: displayWeight(metric === "e1rm" ? p.e1rmKg : p.volumeKg, unit) ?? 0,
    }));
  }, [entries, active, range, metric, unit, now]);

  if (exercises.length === 0) {
    return (
      <section className="card p-5 text-sm text-muted">
        Log a few sessions and your strength curves will show up here.
      </section>
    );
  }

  const latest = data.at(-1)?.value ?? 0;
  const delta = data.length > 1 ? Math.round((latest - data[0].value) * 10) / 10 : null;
  const label = METRICS.find((m) => m.id === metric)!.label;

  return (
    <section className="card p-5">
      <div className="flex items-center justify-between gap-2">
        <label className="chip relative min-w-0 pr-6">
          <span className="truncate">{active}</span>
          <ChevronDownIcon className="pointer-events-none absolute right-2 h-3 w-3" />
          <select
            value={active}
            onChange={(e) => setSelected(e.target.value)}
            aria-label="Exercise"
            className="absolute inset-0 cursor-pointer opacity-0"
          >
            {exercises.map((ex) => (
              <option key={ex} value={ex}>
                {ex}
              </option>
            ))}
          </select>
        </label>
        <Segmented
          options={["1RM", "Volume"] as const}
          value={metric === "e1rm" ? "1RM" : "Volume"}
          onChange={(v) => setMetric(v === "1RM" ? "e1rm" : "volume")}
        />
      </div>

      <p className="eyebrow mt-5">{label}</p>
      <div className="mt-1 flex items-baseline gap-2.5">
        <span className="display text-[44px] leading-none">
          {metric === "volume" ? Math.round(latest).toLocaleString("en-GB") : latest}
        </span>
        <span className="text-muted">{unit}</span>
        {delta != null && delta !== 0 && (
          <span className={`chip ml-auto ${delta > 0 ? "chip-accent" : ""}`}>
            {delta > 0 ? "+" : ""}
            {metric === "volume" ? Math.round(delta).toLocaleString("en-GB") : delta} {unit}
          </span>
        )}
      </div>

      {data.length < 2 ? (
        <p className="mt-6 text-sm text-muted">
          {data.length === 0 ? "No working sets in this range." : "Log this lift again to see a trend."}
        </p>
      ) : (
        <div className="-mx-1 mt-4 h-44" aria-label={`${label} chart`}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 6, bottom: 0, left: 6 }}>
              <defs>
                <linearGradient id="accentFill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="#c8ff2e" stopOpacity={0.35} />
                  <stop offset="1" stopColor="#c8ff2e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" hide />
              <YAxis hide domain={["dataMin - 5", "dataMax + 5"]} />
              <Tooltip
                cursor={{ stroke: "#26262a" }}
                contentStyle={{ background: "#141416", border: "1px solid #26262a", borderRadius: 12, fontSize: 12 }}
                labelStyle={{ color: "#8b8b92" }}
                itemStyle={{ color: "#f4f4f2" }}
                formatter={(v) => [`${v} ${unit}`, label]}
                labelFormatter={(d) =>
                  new Date(String(d)).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
                }
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#c8ff2e"
                strokeWidth={2.5}
                fill="url(#accentFill)"
                dot={false}
                isAnimationActive={!reducedMotion}
                activeDot={{ r: 5, fill: "#c8ff2e", stroke: "#141416", strokeWidth: 3 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
      {data.length >= 2 && (
        <div className="mt-1 flex justify-between font-mono text-[11px] text-muted">
          <span>{new Date(data[0].date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
          <span>{new Date(data[data.length - 1].date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
        </div>
      )}
      <div className="mt-4 flex justify-center">
        <Segmented options={RANGES.map((r) => r.id)} value={range} onChange={setRange} />
      </div>
    </section>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex flex-none rounded-xl border border-line bg-surface-2 p-[3px]" role="tablist">
      {options.map((o) => (
        <button
          key={o}
          role="tab"
          aria-selected={value === o}
          onClick={() => onChange(o)}
          className={`rounded-[9px] px-2.5 py-1.5 text-[13px] font-semibold transition-colors ${
            value === o ? "bg-text text-bg" : "text-muted"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}
