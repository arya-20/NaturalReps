"use client";

import { useState } from "react";
import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { DayTotals, useNutritionHistory } from "@/lib/nutrition";
import { Segmented } from "@/components/ProgressCharts";

const WATER = "#5ac8fa";
const RANGES = ["7D", "30D"] as const;

/** Did they eat / drink enough? Daily bars vs goal, days-hit count and averages. */
export default function NutritionHistory({ title }: { title?: string }) {
  const [range, setRange] = useState<(typeof RANGES)[number]>("7D");
  const days = range === "7D" ? 7 : 30;
  const { series, meta } = useNutritionHistory(days);
  const g = meta.goals;
  const logged = series.filter((d) => d.logged);

  const header = (
    <div className={`flex items-center ${title ? "justify-between" : "justify-end"}`}>
      {title && <h2 className="text-[17px] font-semibold">{title}</h2>}
      {logged.length > 0 && <Segmented options={RANGES} value={range} onChange={setRange} />}
    </div>
  );

  if (!logged.length)
    return (
      <div className="space-y-3">
        {header}
        <section className="card p-5 text-sm text-muted">Log protein or water in the Nutrition tab and your daily history shows up here.</section>
      </div>
    );

  return (
    <div className="space-y-3">
      {header}
      <MetricCard
        title="Protein"
        unit="g"
        series={series}
        pick={(d) => d.protein_g}
        goal={g.protein_g}
        color="#c8ff2e"
        days={days}
      />
      <MetricCard
        title="Water"
        unit="L"
        series={series}
        pick={(d) => d.water_ml / 1000}
        goal={g.water_ml / 1000}
        color={WATER}
        days={days}
        decimals={1}
      />
      {meta.extras && (
        <div className="grid grid-cols-3 gap-2">
          {([
            ["Carbs", (d: DayTotals) => d.carbs_g, "g"],
            ["Fibre", (d: DayTotals) => d.fibre_g, "g"],
            ["Calories", (d: DayTotals) => d.kcal, ""],
          ] as const).map(([label, pick, u]) => (
            <div key={label} className="card p-3.5">
              <b className="display block text-[22px] leading-none">
                {Math.round(logged.reduce((s, d) => s + pick(d), 0) / logged.length)}
                {u}
              </b>
              <span className="eyebrow mt-1.5 block">Avg {label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MetricCard({
  title,
  unit,
  series,
  pick,
  goal,
  color,
  days,
  decimals = 0,
}: {
  title: string;
  unit: string;
  series: DayTotals[];
  pick: (d: DayTotals) => number;
  goal: number;
  color: string;
  days: number;
  decimals?: number;
}) {
  const data = series.map((d) => ({ date: d.date, v: Number(pick(d).toFixed(2)), logged: d.logged }));
  const logged = data.filter((d) => d.logged);
  const avg = logged.length ? logged.reduce((s, d) => s + d.v, 0) / logged.length : 0;
  const hit = data.filter((d) => goal > 0 && d.v >= goal).length;
  const letter = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { weekday: "narrow" });

  return (
    <section className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="eyebrow">{title}</p>
          <p className="display mt-1.5 text-[34px] leading-none">
            {avg.toFixed(decimals)}
            <span className="ml-1 text-[15px] font-normal tracking-normal text-muted">{unit} avg</span>
          </p>
        </div>
        <span className={`chip ${hit >= Math.ceil(days * 0.7) ? "chip-accent" : ""}`}>
          Goal hit {hit}/{days}
        </span>
      </div>
      <div className="-mx-1 mt-4 h-28" aria-label={`${title} per day`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 6, right: 4, bottom: 0, left: 4 }} barCategoryGap={days > 7 ? 2 : 8}>
            <XAxis
              dataKey="date"
              tickFormatter={days > 7 ? () => "" : letter}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "#8b8b92", fontSize: 11 }}
              interval={0}
              height={days > 7 ? 4 : 18}
            />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.04)" }}
              contentStyle={{ background: "#141416", border: "1px solid #26262a", borderRadius: 12, fontSize: 12 }}
              labelStyle={{ color: "#8b8b92" }}
              itemStyle={{ color: "#f4f4f2" }}
              formatter={(v) => [`${v} ${unit}`, title]}
              labelFormatter={(d) => new Date(String(d)).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}
            />
            {goal > 0 && <ReferenceLine y={goal} stroke="#8b8b92" strokeDasharray="4 4" strokeOpacity={0.6} />}
            <Bar dataKey="v" radius={[4, 4, 4, 4]} isAnimationActive={false}>
              {data.map((d) => (
                <Cell key={d.date} fill={goal > 0 && d.v >= goal ? color : d.logged ? `${color}55` : "#1c1c1f"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs text-muted">
        Dashed line = goal ({goal.toFixed(decimals)} {unit}). Bright bars hit it.
      </p>
    </section>
  );
}
