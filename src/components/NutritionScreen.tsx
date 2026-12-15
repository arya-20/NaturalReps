"use client";

import { useState } from "react";
import { DEFAULT_META, NutritionMeta, Usual, blankEntry, useNutrition } from "@/lib/nutrition";
import { NutritionEntry } from "@/lib/types";
import { ChevronDownIcon, CloseIcon, PlusIcon, SettingsIcon, TrashIcon } from "@/components/icons";

const WATER = "#5ac8fa";

function Bar({ value, goal, color }: { value: number; goal: number; color: string }) {
  const pct = goal > 0 ? Math.min(100, (value / goal) * 100) : 0;
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

const fmtL = (ml: number) => String(Number((ml / 1000).toFixed(2))); // 3000 → "3", 1250 → "1.25"

export default function NutritionScreen() {
  const [date, setDate] = useState(() => new Date());
  const { entries, totals, meta, add, remove, saveMeta, error } = useNutrition(date);
  const [sheet, setSheet] = useState<"custom" | "goals" | null>(null);
  const g = meta.goals;

  const today = new Date();
  const isToday = date.toDateString() === today.toDateString();
  const shift = (d: number) => setDate((x) => new Date(x.getFullYear(), x.getMonth(), x.getDate() + d));
  const dayLabel = isToday
    ? "Today"
    : date.toDateString() === new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1).toDateString()
    ? "Yesterday"
    : date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h1 className="display text-[34px]">Nutrition</h1>
        <button onClick={() => setSheet("goals")} aria-label="Nutrition goals" className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface">
          <SettingsIcon className="h-[18px] w-[18px]" />
        </button>
      </div>

      {/* day switcher */}
      <div className="mb-4 flex items-center justify-between">
        <button onClick={() => shift(-1)} aria-label="Previous day" className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface">
          <ChevronDownIcon className="h-4 w-4 rotate-90" />
        </button>
        <span className="text-[15px] font-semibold">{dayLabel}</span>
        <button onClick={() => shift(1)} disabled={isToday} aria-label="Next day" className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface disabled:opacity-30">
          <ChevronDownIcon className="h-4 w-4 -rotate-90" />
        </button>
      </div>

      {error && <p className="mb-3 text-sm text-warn">{error}</p>}

      {/* protein */}
      <section className="card mb-3 p-5">
        <div className="flex items-baseline justify-between">
          <p className="eyebrow">Protein</p>
          <p className="text-xs text-muted">{Math.max(0, g.protein_g - totals.protein_g)} g to go</p>
        </div>
        <p className="display mt-2 text-[52px] leading-none">
          {Math.round(totals.protein_g)}
          <span className="ml-1.5 text-[20px] font-normal tracking-normal text-muted">/ {g.protein_g} g</span>
        </p>
        <div className="mt-4"><Bar value={totals.protein_g} goal={g.protein_g} color="var(--accent)" /></div>
        <div className="mt-4 flex gap-2">
          {[10, 25, 40].map((n) => (
            <button key={n} onClick={() => add({ ...blankEntry(), protein_g: n })} className="h-11 flex-1 rounded-2xl border border-line bg-surface-2 text-sm font-semibold active:scale-95">
              +{n} g
            </button>
          ))}
        </div>
      </section>

      {/* water */}
      <section className="card mb-3 p-5">
        <div className="flex items-baseline justify-between">
          <p className="eyebrow">Water</p>
          <p className="text-xs text-muted">{fmtL(Math.max(0, g.water_ml - totals.water_ml))} L to go</p>
        </div>
        <p className="display mt-2 text-[52px] leading-none">
          {fmtL(totals.water_ml)}
          <span className="ml-1.5 text-[20px] font-normal tracking-normal text-muted">/ {fmtL(g.water_ml)} L</span>
        </p>
        <div className="mt-4"><Bar value={totals.water_ml} goal={g.water_ml} color={WATER} /></div>
        <div className="mt-4 flex gap-2">
          {[250, 500, 750].map((n) => (
            <button key={n} onClick={() => add({ ...blankEntry(), water_ml: n })} className="h-11 flex-1 rounded-2xl border border-line bg-surface-2 text-sm font-semibold active:scale-95">
              +{n} ml
            </button>
          ))}
        </div>
      </section>

      {/* optional extras */}
      {meta.extras && (
        <section className="mb-3 grid grid-cols-3 gap-2">
          {([
            ["Carbs", totals.carbs_g, g.carbs_g, "g"],
            ["Fibre", totals.fibre_g, g.fibre_g, "g"],
            ["Calories", totals.kcal, g.kcal, ""],
          ] as const).map(([label, v, goal, u]) => (
            <div key={label} className="card p-3.5">
              <b className="display block text-[24px] leading-none">{Math.round(v)}{u}</b>
              <span className="eyebrow mt-1.5 block">{label}</span>
              {goal ? <div className="mt-2.5"><Bar value={v} goal={goal} color="var(--text)" /></div> : null}
            </div>
          ))}
        </section>
      )}

      {/* usuals + custom */}
      <div className="mb-7 flex flex-wrap gap-2">
        {meta.usuals.map((u) => (
          <button key={u.label} onClick={() => add({ ...u })} className="chip py-2 text-[13px] text-text">
            {u.label}
            <span className="text-muted">{u.protein_g ? `${u.protein_g} g` : u.water_ml ? `${u.water_ml} ml` : ""}</span>
          </button>
        ))}
        <button onClick={() => setSheet("custom")} className="chip py-2 text-[13px] text-accent">
          <PlusIcon className="h-3 w-3" /> Custom
        </button>
      </div>

      {/* log */}
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-[17px] font-semibold">Log</h2>
        <span className="text-[13px] text-muted">{entries.length} entries</span>
      </div>
      {entries.length === 0 ? (
        <p className="card border-dashed p-6 text-center text-sm text-muted">Nothing yet. Tap a button above.</p>
      ) : (
        <ul className="card divide-y divide-line">
          {[...entries].reverse().map((e) => (
            <li key={e.id} className="flex items-center gap-3 px-4 py-3">
              <span className="w-11 flex-none font-mono text-xs text-muted">
                {new Date(e.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
              </span>
              <span className="min-w-0 flex-1 truncate text-[15px]">{describe(e)}</span>
              <button onClick={() => remove(e)} aria-label="Delete entry" className="grid h-8 w-8 place-items-center text-muted hover:text-fail">
                <TrashIcon className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {sheet === "custom" && (
        <CustomSheet
          extras={meta.extras}
          onClose={() => setSheet(null)}
          onAdd={(e, keep) => {
            add(e);
            if (keep && e.label) saveMeta({ usuals: [...meta.usuals.filter((u) => u.label !== e.label), e as Usual] });
            setSheet(null);
          }}
        />
      )}
      {sheet === "goals" && <GoalsSheet meta={meta} onSave={saveMeta} onClose={() => setSheet(null)} />}
    </div>
  );
}

function describe(e: NutritionEntry): string {
  const parts = [
    e.protein_g ? `${e.protein_g} g protein` : "",
    e.water_ml ? `${e.water_ml} ml water` : "",
    e.carbs_g ? `${e.carbs_g} g carbs` : "",
    e.fibre_g ? `${e.fibre_g} g fibre` : "",
    e.kcal ? `${e.kcal} kcal` : "",
  ].filter(Boolean);
  return e.label ? `${e.label} · ${parts.join(", ")}` : parts.join(", ");
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px]" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/60" />
      <div className="absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto rounded-t-[28px] border-t border-line bg-surface px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-3" style={{ animation: "sheet-in 220ms cubic-bezier(.2,.8,.2,1)" }}>
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full bg-surface-2">
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function NumField({ label, unit, value, onChange }: { label: string; unit: string; value: number; onChange: (n: number) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 py-2.5">
      <span className="text-[15px]">{label}</span>
      <span className="flex items-center gap-2">
        <input
          type="number"
          inputMode="decimal"
          min={0}
          value={value || ""}
          placeholder="0"
          onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
          className="w-24 rounded-xl border border-line bg-surface-2 px-3 py-2 text-right font-mono outline-none focus:border-accent"
        />
        <span className="w-7 text-sm text-muted">{unit}</span>
      </span>
    </label>
  );
}

function CustomSheet({ extras, onAdd, onClose }: { extras: boolean; onAdd: (e: Usual, keep: boolean) => void; onClose: () => void }) {
  const [e, setE] = useState<Usual>({ label: "", ...blankEntry() });
  const [keep, setKeep] = useState(false);
  const set = (k: keyof Usual) => (n: number) => setE((x) => ({ ...x, [k]: n }));
  const empty = !e.protein_g && !e.water_ml && !e.carbs_g && !e.fibre_g && !e.kcal;
  return (
    <Sheet title="Add custom" onClose={onClose}>
      <input
        value={e.label}
        onChange={(ev) => setE((x) => ({ ...x, label: ev.target.value.slice(0, 40) }))}
        placeholder="Name (optional), e.g. Chicken & rice"
        aria-label="Name"
        className="mb-2 w-full rounded-2xl border border-line bg-surface-2 px-4 py-3 text-[15px] outline-none placeholder:text-muted focus:border-accent"
      />
      <div className="divide-y divide-line">
        <NumField label="Protein" unit="g" value={e.protein_g} onChange={set("protein_g")} />
        <NumField label="Water" unit="ml" value={e.water_ml} onChange={set("water_ml")} />
        {extras && (
          <>
            <NumField label="Carbs" unit="g" value={e.carbs_g} onChange={set("carbs_g")} />
            <NumField label="Fibre" unit="g" value={e.fibre_g} onChange={set("fibre_g")} />
            <NumField label="Calories" unit="kcal" value={e.kcal} onChange={set("kcal")} />
          </>
        )}
      </div>
      {e.label.trim() && (
        <label className="mt-3 flex items-center gap-2.5 text-sm">
          <input type="checkbox" checked={keep} onChange={(ev) => setKeep(ev.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
          Save as a quick-add button
        </label>
      )}
      <button
        disabled={empty}
        onClick={() => onAdd({ ...e, label: e.label.trim() }, keep)}
        className="mt-5 h-14 w-full rounded-[18px] bg-accent text-base font-semibold text-on-accent disabled:opacity-40"
      >
        Add
      </button>
    </Sheet>
  );
}

export function GoalsSheet({ meta, onSave, onClose }: { meta: NutritionMeta; onSave: (m: Partial<NutritionMeta>) => void; onClose: () => void }) {
  const [goals, setGoals] = useState({ ...DEFAULT_META.goals, ...meta.goals });
  const [extras, setExtras] = useState(meta.extras);
  const [usuals, setUsuals] = useState(meta.usuals);
  const set = (k: keyof typeof goals) => (n: number) => setGoals((x) => ({ ...x, [k]: n }));
  return (
    <Sheet title="Daily goals" onClose={onClose}>
      <div className="divide-y divide-line">
        <NumField label="Protein" unit="g" value={goals.protein_g} onChange={set("protein_g")} />
        <NumField label="Water" unit="ml" value={goals.water_ml} onChange={set("water_ml")} />
        <label className="flex items-center justify-between py-3">
          <span className="text-[15px]">Also track carbs, fibre &amp; calories</span>
          <input type="checkbox" checked={extras} onChange={(e) => setExtras(e.target.checked)} className="h-5 w-5 accent-[var(--accent)]" />
        </label>
        {extras && (
          <>
            <NumField label="Carbs" unit="g" value={goals.carbs_g ?? 0} onChange={set("carbs_g")} />
            <NumField label="Fibre" unit="g" value={goals.fibre_g ?? 0} onChange={set("fibre_g")} />
            <NumField label="Calories" unit="kcal" value={goals.kcal ?? 0} onChange={set("kcal")} />
          </>
        )}
      </div>
      {usuals.length > 0 && (
        <>
          <p className="eyebrow mb-2 mt-5">Quick-add buttons</p>
          <ul className="space-y-1.5">
            {usuals.map((u) => (
              <li key={u.label} className="flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2 text-sm">
                {u.label}
                <button onClick={() => setUsuals((x) => x.filter((y) => y.label !== u.label))} aria-label={`Remove ${u.label}`} className="text-muted hover:text-fail">
                  <TrashIcon className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <button
        onClick={() => {
          onSave({ goals, extras, usuals });
          onClose();
        }}
        className="mt-5 h-14 w-full rounded-[18px] bg-accent text-base font-semibold text-on-accent"
      >
        Save
      </button>
    </Sheet>
  );
}
