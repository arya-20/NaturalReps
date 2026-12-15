# NaturalReps — Project Context & Next Steps

_A working brief for the app. Keep real keys out of this file._

## One-line description (for non-technical readers)
**NaturalReps is a phone app where you log your gym workout by speaking or typing as you train ("bench 80 for 8", "same again"); it understands you on the phone itself, so it's instant, free and works offline. Built with TypeScript and Next.js, hosted on Vercel.**

## Where everything lives
| Thing | Location |
|---|---|
| Live app (hosting) | **Vercel** → https://natural-reps.vercel.app |
| Source code (git) | **GitHub** → https://github.com/arya-20/NaturalReps |
| Local project folder | `~/local-projects/personal/NaturalReps` (outside OneDrive) |
| Auth + database | **Firebase** → console.firebase.google.com (project `naturalreps`) |
| Firebase config (local dev) | `.env.local` → `NEXT_PUBLIC_FIREBASE_*` (template: `.env.example`) |
| Firebase config (production) | Vercel → Environment Variables → `NEXT_PUBLIC_FIREBASE_*` |
| Deploy trigger | any `git push` to `main` → Vercel auto-deploys |
| Headless screenshot tool | Microsoft Edge (`--headless=new --screenshot=`; min window width ~500px) |

## Stack
- Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4
- **On-device parser** (`lib/ruleParser.ts`) — runs on the device, no network
- Firebase Auth (Google + email/password) + Cloud Firestore with persistent offline cache
- IndexedDB fallback when signed out; Recharts; Geist + Geist Mono
- Tests: Node's built-in test runner (`npm test`, ~900 cases)

## How the parser works
1. Clean text, turn number words into numbers ("one hundred and twenty" → 120).
2. Find exercise names: exact alias → user-learned phrase → typo-tolerant (edit distance) → sound-alike (simplified Metaphone).
3. Tag remaining words (kg, for, x, sets, warm up, failure, same again, then…).
4. Apply gym-grammar patterns ("3x8 at 80", "80 for 8, 8, 6", "60, 65, 70… all 8 reps").
5. Flag anything guessed (confidence "low") so the UI says "check the numbers".

`parseIntoSession()` adds an utterance to a live session: a lift name alone starts an empty card; bare numbers go to the current lift; "same again" / "last one to failure" edit the last set.

## Project map
```
src/
  app/page.tsx              # tabs + live session wiring (+ starts session & timer)
  components/
    SessionScreen.tsx       # live session: timer, rest timer, cards, voice/text dock, undo, finish (name + notes)
    NutritionScreen.tsx     # protein + water (carbs/fibre/kcal optional), quick-add, goals
    ExercisePicker.tsx      # search / rename / create custom exercise
    WorkoutView.tsx         # read-only list + editable ExerciseCard
    HomeScreen.tsx · ProfileScreen.tsx · ProgressCharts.tsx · BottomNav.tsx · AuthScreen.tsx
  lib/
    ruleParser.ts           # on-device parser (parseWorkoutRules, parseIntoSession)
    exercises.ts            # catalogue (~115 lifts + aliases), matching, sound-alike keys
    userVocab.ts            # custom exercises + learned phrases (localStorage)
    session.ts              # useActiveSession (persisted to localStorage, undo)
    nutrition.ts            # useNutrition (Firestore live + offline; localStorage when signed out)
    stats.ts                # week summary, streaks, PRs, session titles, e1RM series
    firebase.ts · firestore.ts · storage.ts · useStorage.ts · auth.tsx · settings.tsx · units.ts
test/
  ruleParser.test.ts · holdout.test.ts · session.test.ts · variations.test.ts
```

## Improving parser accuracy
- New slang / mis-hearing → add to `aliases` in `src/lib/exercises.ts` (never rename an existing `name`).
- New phrasing → add a case to `test/ruleParser.test.ts`, run `npm test`, fix.
- Users can also teach it: renaming a card learns the phrase; "Add as new exercise" creates custom lifts.

## Data model
```ts
users/{uid}/workouts/{id}     WorkoutEntry { id, created_at, raw_text, duration_s?, title?, notes?,
                                exercises: [{ exercise, sets: [{ weight_kg, reps, warmup, to_failure }] }] }
users/{uid}/nutrition/{date}  { date: "YYYY-MM-DD", entries: [{ id, at, label?, protein_g, carbs_g, fibre_g, kcal, water_ml }] }
users/{uid}/meta/nutrition    { goals, usuals, extras }
```
Rules (`firestore.rules`): owner-only access, field whitelists and size limits. **Publish them in the Firebase console after every change.**
Weights always stored in **kg**; display converts to the chosen unit.

## Firebase setup (done — for reference)
1. Authentication → Sign-in method → enable **Email/Password** and **Google**.
2. Firestore → create (europe-west2) → publish `firestore.rules`.
3. Authentication → Settings → **Authorized domains** → add `natural-reps.vercel.app`.

## Next steps
- Friends tab: feed of friends' sessions (needs new Firestore rules + usernames/invites).
- Native iOS via **Capacitor**: Apple speech recognition with exercise-name hints, Apple Health, App Store ($99/yr).
- Edit saved workouts.

## Known caveats
- Web voice input depends on the browser (Safari/Chrome OK); hidden if unsupported.
- Google sign-in can be unreliable in iOS home-screen mode; email login is reliable.
