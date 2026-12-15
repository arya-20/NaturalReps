// Accuracy corpus for the on-device parser. Run: npm test
// Format: "Exercise: 80x8 80x8w 70x8f | Next Exercise: bwx10"
//   w = warm-up, f = to failure, bw = no weight (bodyweight)
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseWorkoutRules } from "../src/lib/ruleParser";
import type { ParsedWorkout } from "../src/lib/types";

const r = (n: number, s: string) => Array(n).fill(s).join(" ");

function fmt(w: ParsedWorkout): string {
  return w.exercises
    .map(
      (e) =>
        `${e.exercise}: ` +
        e.sets
          .map((s) => `${s.weight_kg ?? "bw"}x${s.reps ?? "?"}${s.warmup ? "w" : ""}${s.to_failure ? "f" : ""}`)
          .join(" ")
    )
    .join(" | ");
}

const CASES: [string, string][] = [
  // --- typed, structured ---
  ["4 sets of lat pull down, first set was warm up with 50kg 10 reps, then 3 sets 60, 65 and 70kg, all 8 reps, last one to failure",
    "Lat Pulldown: 50x10w 60x8 65x8 70x8f"],
  ["bench 3x8 at 80kg", `Barbell Bench Press: ${r(3, "80x8")}`],
  ["bench 80kg 3x8", `Barbell Bench Press: ${r(3, "80x8")}`],
  ["squat 100 for 5, 110 for 5, 120 for 3", "Back Squat: 100x5 110x5 120x3"],
  ["3 sets of 10 lateral raises with 12s", `Lateral Raise: ${r(3, "12x10")}`],
  ["incline db press 30s for 10, 9, 8", "Incline Dumbbell Press: 30x10 30x9 30x8"],
  ["pull ups 3x10", `Pull-Up: ${r(3, "bwx10")}`],
  ["deadlift 140x5 160x3 180x1", "Deadlift: 140x5 160x3 180x1"],
  ["rdl 100kg 2 sets of 8 then curls 30 3x10", `Romanian Deadlift: ${r(2, "100x8")} | Barbell Curl: ${r(3, "30x10")}`],
  ["leg press 200 for 12 12 10", "Leg Press: 200x12 200x12 200x10"],
  ["ohp 50 x 5 x 3", `Overhead Press: ${r(3, "50x5")}`],
  ["3x5 squats at 120kg", `Back Squat: ${r(3, "120x5")}`],
  ["lat pulldown 60 for 10, same again, then 65 for 8", "Lat Pulldown: 60x10 60x10 65x8"],
  ["squats 2 plates for 5", "Back Squat: 100x5"],
  ["hammer curls 14kg 3 sets of 12", `Hammer Curl: ${r(3, "14x12")}`],
  ["tricep pushdowns 25 for 12, 12, 10, then overhead extensions 20 for 12",
    "Tricep Pushdown: 25x12 25x12 25x10 | Overhead Tricep Extension: 20x12"],
  ["face pulls 3x15 at 20", `Face Pull: ${r(3, "20x15")}`],
  ["leg extensions 4 sets of 12 at 50 kilos", `Leg Extension: ${r(4, "50x12")}`],
  ["calf raises 3 sets of 15 at 60", `Calf Raise: ${r(3, "60x15")}`],
  ["dips bodyweight 3x10", `Chest Dip: ${r(3, "bwx10")}`],
  ["weighted pull ups 10kg for 6, 6, 5", "Pull-Up: 10x6 10x6 10x5"],
  ["seated cable row 55kg 10 reps 3 sets", `Seated Cable Row: ${r(3, "55x10")}`],
  ["hack squat 140 x 10 x 3", `Hack Squat: ${r(3, "140x10")}`],
  ["romanian deadlifts 3 sets of 8 at 100", `Romanian Deadlift: ${r(3, "100x8")}`],
  ["bulgarian split squats 20s 3x8 each leg", `Bulgarian Split Squat: ${r(3, "20x8")}`],
  ["chest press machine 70 for 10 then pec deck 50 for 12 12", "Machine Chest Press: 70x10 | Pec Deck: 50x12 50x12"],
  ["bench 100 for 1", "Barbell Bench Press: 100x1"],
  ["squat 60x10, 80x5, 100x3, 120x1", "Back Squat: 60x10 80x5 100x3 120x1"],
  ["incline bench 60kg 8 reps, 70kg 6 reps, 75kg 5 reps", "Incline Barbell Bench Press: 60x8 70x6 75x5"],
  ["hip thrust 100 for 10 3 sets", `Hip Thrust: ${r(3, "100x10")}`],
  ["skull crushers 30 for 10 10 8", "Skull Crusher: 30x10 30x10 30x8"],
  ["preacher curls 25 3 sets of 10", `Preacher Curl: ${r(3, "25x10")}`],
  ["leg press 3 by 10 at 180", `Leg Press: ${r(3, "180x10")}`],
  ["front squat 80 for 5 then back squat 100 for 5", "Front Squat: 80x5 | Back Squat: 100x5"],
  ["warm up set of bench at 40 for 15 then 3 sets of 8 at 80", `Barbell Bench Press: 40x15w ${r(3, "80x8")}`],
  ["ez bar curl 30 for 12", "EZ-Bar Curl: 30x12"],
  ["cable flys 15 for 15 15 12", "Cable Fly: 15x15 15x15 15x12"],
  ["bench 80 for 8 x 3", `Barbell Bench Press: ${r(3, "80x8")}`],
  ["shoulder press machine 40 for 10", "Machine Shoulder Press: 40x10"],
  ["goblet squats 24kg 3 x 12", `Goblet Squat: ${r(3, "24x12")}`],
  ["chin ups 8 7 6", "Pull-Up: bwx8 bwx7 bwx6"],
  ["squat 140 5 5 5", "Back Squat: 140x5 140x5 140x5"],
  ["bench 100 kg 5 reps 2 sets, then 90 for 8", "Barbell Bench Press: 100x5 100x5 90x8"],
  ["leg curls 40 for 12, then leg extensions 50 for 12, then calf raises 80 for 15",
    "Leg Curl: 40x12 | Leg Extension: 50x12 | Calf Raise: 80x15"],
  ["incline smith 60 3x10", `Incline Smith Machine Press: ${r(3, "60x10")}`],
  ["lat raises 10kg 4 sets 15 reps", `Lateral Raise: ${r(4, "10x15")}`],
  ["close grip bench 70 for 8 8 8", `Close-Grip Bench Press: ${r(3, "70x8")}`],
  ["bench 80 for 5 sets of 5", `Barbell Bench Press: ${r(5, "80x5")}`],
  ["pulldowns 55 65 70 for 10", "Lat Pulldown: 55x10 65x10 70x10"],
  ["squat 3 sets 100x5", `Back Squat: ${r(3, "100x5")}`],
  ["bench press 100kg x 5", "Barbell Bench Press: 100x5"],
  ["8 reps of bench at 70", "Barbell Bench Press: 70x8"],
  ["3 sets of bench at 80 for 8, then 3 sets of rows at 60 for 10",
    `Barbell Bench Press: ${r(3, "80x8")} | Bent-Over Barbell Row: ${r(3, "60x10")}`],
  ["first set warm up 60 for 10 on bench then 100 for 5", "Barbell Bench Press: 60x10w 100x5"],
  ["bench 3x8 80kg, incline db 3x10 30s", `Barbell Bench Press: ${r(3, "80x8")} | Incline Dumbbell Press: ${r(3, "30x10")}`],
  ["squat 100kg for 5 reps, 3 sets", `Back Squat: ${r(3, "100x5")}`],
  ["leg press 180kg 12, 10, 8", "Leg Press: 180x12 180x10 180x8"],
  ["4x10 leg extensions at 45", `Leg Extension: ${r(4, "45x10")}`],
  ["rear delt fly 10s for 15 x3", `Rear Delt Fly: ${r(3, "10x15")}`],
  ["t bar row 60 for 10, 10, 8", "T-Bar Row: 60x10 60x10 60x8"],
  ["seated row 60 for 12 then 2 more", `Seated Cable Row: ${r(3, "60x12")}`],
  ["bench 80 for 8, 8, 7 last set to failure", "Barbell Bench Press: 80x8 80x8 80x7f"],

  // --- spoken (no punctuation, number words, mis-hearings) ---
  ["bench three sets of eight at eighty", `Barbell Bench Press: ${r(3, "80x8")}`],
  ["bench press sixty for ten then eighty for eight eight and six", "Barbell Bench Press: 60x10 80x8 80x8 80x6"],
  ["lateral raises ten kilos fifteen reps three sets", `Lateral Raise: ${r(3, "10x15")}`],
  ["squat one hundred for five five and five", `Back Squat: ${r(3, "100x5")}`],
  ["deadlift one hundred and eighty for three", "Deadlift: 180x3"],
  ["dead lift 200 for 1", "Deadlift: 200x1"],
  ["lap pulldown 50 for 12", "Lat Pulldown: 50x12"],
  ["lat pull down sixty kilos ten reps three sets", `Lat Pulldown: ${r(3, "60x10")}`],
  ["i did three sets of twelve on the leg curl at forty five", `Leg Curl: ${r(3, "45x12")}`],
  ["ohp forty kilos eight reps", "Overhead Press: 40x8"],
  ["squat a hundred and twenty for five", "Back Squat: 120x5"],
  ["bench sixty two point five for eight", "Barbell Bench Press: 62.5x8"],
  ["curls twelve and a half kilos for ten", "Barbell Curl: 12.5x10"],
  ["did bench today 60 for 10 warm up then 80 for 6 6 and 5 last set to failure",
    "Barbell Bench Press: 60x10w 80x6 80x6 80x5f"],
  ["leg press two hundred for twelve twelve and ten", "Leg Press: 200x12 200x12 200x10"],
  ["incline dumbbell press thirty twos for ten ten and eight", "Incline Dumbbell Press: 32x10 32x10 32x8"],
  ["romanian dead lifts a hundred for eight then leg curls fifty for twelve", "Romanian Deadlift: 100x8 | Leg Curl: 50x12"],
  ["lateral race 12 for 15", "Lateral Raise: 12x15"],
  ["tricep push downs 30 for 12 12 and 10", "Tricep Pushdown: 30x12 30x12 30x10"],
  ["superset curls 15 for 12 and pushdowns 20 for 12", "Barbell Curl: 15x12 | Tricep Pushdown: 20x12"],
  ["5 by 5 squats 100", `Back Squat: ${r(5, "100x5")}`],
  ["benched 80 for 8 three times", `Barbell Bench Press: ${r(3, "80x8")}`],
  ["squats 100 for 5 then dropped to 80 for 10", "Back Squat: 100x5 80x10"],
  ["zercher squat 3x5 at 100", `Zercher Squat: ${r(3, "100x5")}`],
  ["landmine press 30 for 10", "Landmine Press: 30x10"],
  ["leg day squat 100 for 5 leg press 200 for 10", "Back Squat: 100x5 | Leg Press: 200x10"],
];

let passed = 0;
const failures: string[] = [];

for (const [input, expected] of CASES) {
  test(input, () => {
    const got = fmt(parseWorkoutRules(input).workout);
    if (got === expected) passed++;
    else failures.push(`  IN:   ${input}\n  WANT: ${expected}\n  GOT:  ${got}`);
    assert.equal(got, expected);
  });
}

test("pounds are converted when the user's unit is lb", () => {
  assert.equal(fmt(parseWorkoutRules("bench 225 for 5", "lb").workout), "Barbell Bench Press: 102.1x5");
  assert.equal(fmt(parseWorkoutRules("bench 225 lbs for 5").workout), "Barbell Bench Press: 102.1x5");
});

test("clean input is high confidence; gibberish is low", () => {
  assert.equal(parseWorkoutRules("bench 3x8 at 80kg").confidence, "high");
  assert.equal(parseWorkoutRules("went to the gym and felt great").confidence, "low");
  assert.equal(parseWorkoutRules("zercher carries 60 for 30 metres").confidence, "low");
});

test("summary", () => {
  const pct = ((passed / CASES.length) * 100).toFixed(1);
  console.log(`\nRule parser accuracy: ${passed}/${CASES.length} (${pct}%)`);
  if (failures.length) console.log(failures.join("\n\n"));
});
