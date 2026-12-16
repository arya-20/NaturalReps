<div align="center">

<img src="public/icon-192.png" width="72" alt="NaturalReps icon" />

# NaturalReps

**Log lifts the way you talk.**

Say it or type it between sets — _"bench 80 for 8"_, _"same again"_ — and it's logged.
Understood on your phone: instant, free, and works offline.

[**Live app →**](https://natural-reps.vercel.app)

![Next.js](https://img.shields.io/badge/Next.js_16-000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_v4-06B6D4?logo=tailwindcss&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-DD2C00?logo=firebase&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000?logo=vercel&logoColor=white)
![Tests](https://img.shields.io/badge/tests-909_passing-c8ff2e)

<img src="docs/screenshot.png" alt="NaturalReps: home, live workout, nutrition and profile screens" />

</div>

---

## Why

Most trackers make you search exercise lists and tap through menus between every set. NaturalReps gets out of the way: tap **+**, the timer starts, and you just talk. Open the app and you see your week, today's protein and water, and what your friends trained.

## A live session

| You say | What happens |
|---|---|
| _"bench"_ | Bench Press card appears, ready for numbers |
| _"warm up 60 for 10"_ | W · 60 kg × 10 |
| _"80 for 8, 8 and 6"_ | 3 working sets at 80 kg |
| _"last one to failure"_ | marks set 3 as failure |
| _"incline db 30s for 10 10 8"_ | new card, 3 sets |
| _"same again"_ | repeats the last set |

Everything adds to the session — nothing is replaced. What you say appears in the box first so you can check it, each lift shows what you did **last time**, and there's a session timer, rest timer, undo, editable title and start time. The session survives closing the app.

## Features

**Logging**
- **On-device language parser.** No server, no network: exercises, weights, reps, sets, warm-ups and failure from typed or spoken gym-speak (`3x8 at 80`, `100 for 5, 5 and 4`, `two plates`, `thirty twos`, lb → kg).
- **Forgiving matching.** ~115 lifts with slang and abbreviations (`rdl`, `ohp`, `skulls`), typo-tolerant and sound-alike matching for speech mis-hearings (`squad` → Squat, `lateral race` → Lateral Raise).
- **Learns from you.** Rename a card once and your phrase maps there next time; add your own custom exercises.
- **Voice input** via the Web Speech API: live transcript in the box, keeps listening through pauses, and picks the best of several hearings. A one-time guide shows exactly what to say.
- Screen stays awake during a session; rest alert vibrates when it's time to go.

**Nutrition**
- Protein and water front and centre; carbs, fibre and calories optional.
- One-tap quick-adds (+25 g, +500 ml) and your own saved buttons (e.g. "Protein shake"). No photos, no barcodes.

**Social**
- Home is your friends' feed: who trained this week, their sessions and headline lifts, and kudos 💪.
- Add friends by username or invite link. Sharing is a toggle and notes are never shared.

**Profile & settings**
- Profile photo (crop and zoom), username, stats; Progress tab with trend charts, personal bests and nutrition history; Workouts tab with full history.
- Settings: units, rest-timer alert, voice language, auto-log after speaking, keep-screen-on, custom exercises, nutrition goals, sharing, data export, account deletion, privacy policy and terms.

**Insights**
- This week at a glance: training days, weekly volume vs last week, week streak.
- Auto-named sessions (_Pull · Back & Biceps_) and PR badges.
- Estimated 1RM (Epley) or volume per lift over 1M / 3M / 1Y / All, plus personal bests.
- Nutrition history: daily protein and water against your goal, with goal-hit counts.
- Edit any saved workout, including date, time and duration.

**Platform**
- **Offline-first.** Parsing runs on the device; Firestore keeps an on-device cache and syncs when there's signal.
- Firebase Auth (Google or email) with per-user storage; IndexedDB when signed out.
- Installable: Add to Home Screen for a full-screen, app-like experience.

## How the parser works

Gym talk is a small, predictable language, so a hand-built grammar is fast, free and gives the same answer every time.

1. **Clean** — normalise text, turn number words into numbers.
2. **Find lifts** — longest alias match → learned phrase → typo-tolerant (edit distance) → sound-alike (simplified Metaphone).
3. **Tag** — `kg`, `for`, `x`, `sets`, `warm up`, `failure`, `same again`, `then`…
4. **Apply patterns** — `3x8` = sets × reps, `100x5` = weight × reps, `60, 65, 70 … all 8 reps` fills the gaps.
5. **Self-check** — anything guessed is flagged so the app asks you to glance at it.

A full parse takes ~0.2 ms. See [`src/lib/ruleParser.ts`](src/lib/ruleParser.ts).

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4, Geist + Geist Mono |
| Parsing | Custom rule-based parser + phonetic/fuzzy matching (no dependencies) |
| Data | Firebase Auth, Cloud Firestore (persistent offline cache), IndexedDB |
| Charts | Recharts |
| Tests | Node's built-in test runner, 900+ cases |
| Hosting | Vercel (auto-deploy on push to `main`) |

## Getting started

```bash
git clone https://github.com/arya-20/NaturalReps.git
cd NaturalReps
npm install
cp .env.example .env.local   # Firebase web config
npm run dev                  # http://localhost:3000
npm test                     # parser + session test suites
```

You'll need a [Firebase](https://console.firebase.google.com) project with **Email/Password** and **Google** sign-in enabled, a Firestore database, and the rules from [`firestore.rules`](firestore.rules) published. Add your domain under *Authentication → Settings → Authorized domains*.

## Project structure

```
src/
  app/page.tsx            # tabs, live session, social provider
  app/privacy · app/terms # legal pages
  components/             # HomeFeed, SessionScreen, NutritionScreen, ProfileScreen, SettingsScreen…
  lib/
    ruleParser.ts         # on-device parser (one-shot, live session, best-transcript pick)
    exercises.ts          # catalogue, aliases, fuzzy + sound-alike matching
    userVocab.ts          # custom exercises + learned phrases
    session.ts            # live session state (persisted, undo)
    social.ts             # profiles, friends, shared feed, kudos
    nutrition.ts          # daily protein / water log + history
    stats.ts              # streaks, PRs, session names, series
test/                     # 900+ parser and session cases
```

## Improving accuracy

Add new slang to `aliases` in [`src/lib/exercises.ts`](src/lib/exercises.ts), add a case to [`test/ruleParser.test.ts`](test/ruleParser.test.ts), run `npm test`.

## Roadmap

- [ ] Native iOS via Capacitor (on-device speech with exercise hints, Apple Health)
- [ ] Routines / templates
- [ ] Comments and PR badges in the feed

---

<div align="center">
<sub>Built by <a href="https://github.com/arya-20">Arya Gurjar</a>.</sub>
</div>
