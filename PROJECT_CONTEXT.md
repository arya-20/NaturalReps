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
users/{uid}/shared/{id}       workout copy without notes — readable by accepted friends
profiles/{uid}                { username, display_name, share, created_at }
usernames/{name}              { uid }
friendships/{uidA_uidB}       { members (sorted), requester, status: pending|accepted, created_at }
```
Rules (`firestore.rules`): owner-only access, field whitelists and size limits. **Publish them in the Firebase console after every change.**
Weights always stored in **kg**; display converts to the chosen unit.

## Firebase setup (done — for reference)
1. Authentication → Sign-in method → enable **Email/Password** and **Google**.
2. Firestore → create (europe-west2) → publish `firestore.rules`.
3. Authentication → Settings → **Authorized domains** → add `natural-reps.vercel.app`.

## Next steps (to-do list, updated 15 Dec 2026)

### Do first (console steps, ~10 min)
1. **Publish `firestore.rules`** — Firebase console → Firestore → Rules → paste file → Publish. Needed for nutrition, Friends and the verified-email write rule.
2. **Test on phone**: one live workout + one water entry → check Firestore Data tab under `users/<uid>`.
3. **Revoke old OpenAI key** (platform.openai.com/api-keys) and delete `OPENAI_API_KEY` from Vercel.
4. **App Check** — Firebase console → App Check → register web app with reCAPTCHA Enterprise → copy site key → Vercel env `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_KEY` → redeploy → watch metrics a few days → then click **Enforce** for Firestore + Auth.
5. **Budget alert** — check Firebase plan (Usage & billing). Spark (free) = can't be charged. If Blaze: Google Cloud console → Billing → Budgets & alerts → £5 budget with email alerts.
6. Check Auth → Templates: verification + password-reset email sender name looks right.

### Build next
1. **Test Friends end-to-end** with a second account (request → accept → workout in feed → kudos). Check rules in Firebase console → Rules Playground.
2. Friends extras: PR badges in feed, comments, back-fill older workouts when sharing is first turned on, block/report.
3. **Native iOS via Capacitor** — needs Xcode; Apple speech recognition with exercise-name hints, Apple Health, App Store ($99/yr).
5. Fix old lint error in `src/lib/settings.tsx` (setState in effect).

### Done (16 Dec 2026, later)
- Home order: week strip + volume-this-week card + today's protein/water → Friends feed.
- Profile tabs: **Progress** (personal bests → trends chart → nutrition history) and **Workouts**.

### Done (16 Dec 2026)
- **Home = friends feed** (Instagram-style): active-this-week avatars (tap to filter), workout cards with headline lifts, kudos 💪, Friends sheet (add / invite / requests) with badge.
- **Profile tab** (replaces Friends + Progress): photo, name, @username, stats row (workouts / friends / week streak), Edit profile, Share profile, verify-email banner; tabs Progress · Workouts · Nutrition.
- **Settings page**: edit profile (photo, name, username change), email status, change password, units, rest-timer alert (vibrates), voice language, keep screen on, my exercises, nutrition goals, friends & sharing, export data (JSON), sign out, delete account, privacy policy (`/privacy`), terms (`/terms`), feedback, version.
- Email verification no longer blocks the app — only social features need it (rules updated).
- Support email is set in `src/lib/app.ts` (currently personal Gmail; change before publishing widely).

### Done (15 Dec 2026, late)
- Progress redesign: Training | Nutrition tabs, one clean chart, compact stats, PBs collapsed; nutrition history (7D/30D bars vs goal line, goal-hit count, averages).
- Friends tab: usernames, requests (accept/decline), invite links (`/?add=username`), feed of friends' shared workouts, sharing toggle (notes never shared).
- Edit saved workouts (Home → expand → Edit).

### Done this session (15 Dec 2026)
- Volt redesign, pro README, iOS home-screen icons.
- OpenAI removed; on-device parser (908 tests) with fuzzy + sound-alike matching, learned phrases, custom exercises.
- Live sessions (timer, rest timer, continuous log, undo, name + notes on finish).
- Exercise picker by muscle group; Nutrition tab; Firestore offline cache.
- Security: email verification gate, forgot password, delete account (cloud + device data), App Check code (inactive until key set), stricter rules (owner-only, field whitelist, size limits, verified-email writes).

## Known caveats
- Web voice input depends on the browser (Safari/Chrome OK); hidden if unsupported.
- Google sign-in can be unreliable in iOS home-screen mode; email login is reliable.
