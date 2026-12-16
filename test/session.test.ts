// Live-session behaviour: each utterance ADDS to the session, never replaces it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseIntoSession, pickBestTranscript } from "../src/lib/ruleParser";
import type { Exercise } from "../src/lib/types";

const fmt = (ex: Exercise[]) =>
  ex
    .map((e) => `${e.exercise}: ` + e.sets.map((s) => `${s.weight_kg ?? "bw"}x${s.reps ?? "?"}${s.warmup ? "w" : ""}${s.to_failure ? "f" : ""}`).join(" "))
    .join(" | ");

function run(steps: string[]) {
  let exercises: Exercise[] = [];
  let current: string | null = null;
  for (const s of steps) ({ exercises, current } = parseIntoSession(s, exercises, current));
  return { got: fmt(exercises).replace(/: (?= \||$)/g, ":"), current };
}

const r = (n: number, s: string) => Array(n).fill(s).join(" ");

const FLOWS: [string[], string, string | null][] = [
  [["bench"], "Barbell Bench Press:", "Barbell Bench Press"],
  [["bench", "80 for 8"], "Barbell Bench Press: 80x8", "Barbell Bench Press"],
  [["bench", "80 for 8", "same again"], "Barbell Bench Press: 80x8 80x8", "Barbell Bench Press"],
  [["bench 80 for 8", "85 for 6", "last one to failure"], "Barbell Bench Press: 80x8 85x6f", "Barbell Bench Press"],
  [["bench 3x8 at 80", "incline db", "30s for 10 10 8", "bench 70 for 12"],
    `Barbell Bench Press: ${r(3, "80x8")} 70x12 | Incline Dumbbell Press: 30x10 30x10 30x8`, "Barbell Bench Press"],
  [["squat", "60 65 70 kg", "all 5 reps"], "Back Squat: 60x5 65x5 70x5", "Back Squat"],
  [["lat pulldown 60 for 10", "2 more"], `Lat Pulldown: ${r(3, "60x10")}`, "Lat Pulldown"],
  [["deadlift", "warm up 60 for 5", "140 for 5", "160 for 3"], "Deadlift: 60x5w 140x5 160x3", "Deadlift"],
  [["80 for 8"], "", null],
  [["curls 15 for 12", "hammer curls 14 for 10", "curls 15 for 10"], "Barbell Curl: 15x12 15x10 | Hammer Curl: 14x10", "Barbell Curl"],
  [["bench 80 for 8", "then 85 for 6"], "Barbell Bench Press: 80x8 85x6", "Barbell Bench Press"],
  [["leg press", "200 for 12 12 10", "one more at 220 for 8"], "Leg Press: 200x12 200x12 200x10 220x8", "Leg Press"],
  [["rows", "3 sets of 10", "at 60"], `Bent-Over Barbell Row: ${r(3, "60x10")}`, "Bent-Over Barbell Row"],
  [["pull ups", "10", "8", "6"], "Pull-Up: bwx10 bwx8 bwx6", "Pull-Up"],
  [["bench", "squat", "deadlift"], "Barbell Bench Press: | Back Squat: | Deadlift:", "Deadlift"],
  [["ohp 50 for 5", "same again", "same again", "last one failed"], "Overhead Press: 50x5 50x5 50x5f", "Overhead Press"],
  [["bench 80 for 8", "squat 100 for 5", "and 110 for 3"], "Barbell Bench Press: 80x8 | Back Squat: 100x5 110x3", "Back Squat"],
  [["lateral raises", "12s for 15 then 10s for 20"], "Lateral Raise: 12x15 10x20", "Lateral Raise"],
];

for (const [steps, want, cur] of FLOWS) {
  test(steps.join(" → "), () => {
    const { got, current } = run(steps);
    assert.equal(got, want);
    assert.equal(current, cur);
  });
}

test("voice: picks the hearing that reads like a workout", () => {
  const bench = [{ exercise: "Barbell Bench Press", sets: [] }];
  assert.equal(pickBestTranscript(["bench ate he for eight", "bench 80 for 8"], [], null), "bench 80 for 8");
  assert.equal(pickBestTranscript(["eighty four eight", "80 for 8"], bench, "Barbell Bench Press"), "80 for 8");
  assert.equal(pickBestTranscript(["same again", "same a gain"], bench, "Barbell Bench Press"), "same again");
  assert.equal(pickBestTranscript(["squat 100 for 5"], [], null), "squat 100 for 5");
});
