// Held-out cases written AFTER the parser was tuned — an honest accuracy check.
// Reported, not asserted: misses here are the backlog for parser improvements.
import { test } from "node:test";
import { parseWorkoutRules } from "../src/lib/ruleParser";
import type { ParsedWorkout } from "../src/lib/types";

const r = (n: number, s: string) => Array(n).fill(s).join(" ");
const fmt = (w: ParsedWorkout) =>
  w.exercises
    .map((e) => `${e.exercise}: ` + e.sets.map((s) => `${s.weight_kg ?? "bw"}x${s.reps ?? "?"}${s.warmup ? "w" : ""}${s.to_failure ? "f" : ""}`).join(" "))
    .join(" | ");

const HOLDOUT: [string, string][] = [
  ["incline bench 3 sets of 10 at 60", `Incline Barbell Bench Press: ${r(3, "60x10")}`],
  ["squats 140kg 3x3", `Back Squat: ${r(3, "140x3")}`],
  ["did 4 sets of 12 on leg press at 160", `Leg Press: ${r(4, "160x12")}`],
  ["dumbbell rows 36 for 10 each arm 3 sets", `Dumbbell Row: ${r(3, "36x10")}`],
  ["overhead press 50 for 6, 6, 5, 5", "Overhead Press: 50x6 50x6 50x5 50x5"],
  ["cable curls 20 for 15 then hammer curls 16 for 10 10", "Cable Curl: 20x15 | Hammer Curl: 16x10 16x10"],
  ["pec deck 3x12 55kg", `Pec Deck: ${r(3, "55x12")}`],
  ["deadlifts 100 for 5 warm up, 160 for 5, 180 for 3", "Deadlift: 100x5w 160x5 180x3"],
  ["leg extension fifty five for fifteen three sets", `Leg Extension: ${r(3, "55x15")}`],
  ["pull ups 10, 8 and 6", "Pull-Up: bwx10 bwx8 bwx6"],
  ["bench 70x10 80x8 90x6 then dips 3x12", `Barbell Bench Press: 70x10 80x8 90x6 | Chest Dip: ${r(3, "bwx12")}`],
  ["hip thrusts 120 kilos 10 reps 4 sets", `Hip Thrust: ${r(4, "120x10")}`],
  ["lat pulldown 3 sets 12 10 8 at 60", "Lat Pulldown: 60x12 60x10 60x8"],
  ["seated calf raise 40 for 20 x 4", `Calf Raise: ${r(4, "40x20")}`],
  ["front squats 90 for 3 sets of 5", `Front Squat: ${r(3, "90x5")}`],
  ["skull crushers 25kg 3 sets of 12 last one to failure", "Skull Crusher: 25x12 25x12 25x12f"],
  ["romanian deadlift eighty kilos twelve reps four sets", `Romanian Deadlift: ${r(4, "80x12")}`],
  ["lateral raises 3x15 with 8kg dumbbells", `Lateral Raise: ${r(3, "8x15")}`],
  ["chest supported row 30s for 12 12 10", "Chest-Supported Row: 30x12 30x12 30x10"],
  ["leg curl 45 for 10 then 50 for 8 then 55 for 6", "Leg Curl: 45x10 50x8 55x6"],
  ["incline db press 3 sets: 34 for 8, 34 for 8, 32 for 9", "Incline Dumbbell Press: 34x8 34x8 32x9"],
  ["bench went 60 for 10, 80 for 5, 100 for 2 and 105 for 1", "Barbell Bench Press: 60x10 80x5 100x2 105x1"],
  ["ab wheel 3 sets of 10", `Ab Wheel Rollout: ${r(3, "bwx10")}`],
  ["shrugs 2 sets of 15 with 40s", `Shrug: ${r(2, "40x15")}`],
  ["trap bar deadlift 180 for 5 5 5", `Trap Bar Deadlift: ${r(3, "180x5")}`],
  ["tricep pushdown thirty for twelve twelve twelve", `Tricep Pushdown: ${r(3, "30x12")}`],
  ["walking lunges 20s 3 sets of 12", `Walking Lunge: ${r(3, "20x12")}`],
  ["squat 3 sets of 5 at 100, then leg press 4 sets of 10 at 200", `Back Squat: ${r(3, "100x5")} | Leg Press: ${r(4, "200x10")}`],
  ["military press 40 for 10 8 6", "Overhead Press: 40x10 40x8 40x6"],
  ["smith squat 80 for 10 and same again", "Smith Machine Squat: 80x10 80x10"],
];

test("holdout accuracy", () => {
  let ok = 0;
  const misses: string[] = [];
  for (const [input, want] of HOLDOUT) {
    const res = parseWorkoutRules(input);
    const got = fmt(res.workout);
    if (got === want) ok++;
    else misses.push(`  IN:   ${input}\n  WANT: ${want}\n  GOT:  ${got}  [${res.confidence}${res.issues.length ? ": " + res.issues.join("; ") : ""}]`);
  }
  console.log(`\nHoldout accuracy: ${ok}/${HOLDOUT.length} (${((ok / HOLDOUT.length) * 100).toFixed(1)}%)`);
  if (misses.length) console.log(misses.join("\n\n"));
});
