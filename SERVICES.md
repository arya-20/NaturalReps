# NaturalReps — Services & Locations

## Services / accounts
| Service | Purpose | Where / URL | Login / owner |
|---|---|---|---|
| **GitHub** | Source code repo | https://github.com/arya-20/NaturalReps | arya-20 |
| **Vercel** | Hosting + deploys | https://natural-reps.vercel.app (dashboard: vercel.com) | GitHub sign-in |
| **Firebase** | Auth (Google + email/pw) + Firestore database | https://console.firebase.google.com — project `naturalreps` | Google account (aryagurjar20@gmail.com) |

No paid APIs — workout parsing runs on the device.

## Keys / config
| Config | Stored where |
|---|---|
| `NEXT_PUBLIC_FIREBASE_*` (production) | Vercel → Environment Variables |
| `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_KEY` (optional, App Check) | Vercel → Environment Variables |
| Local dev | `.env.local` (git-ignored; template in `.env.example`) |

## Code / files
| Item | Location |
|---|---|
| Local project folder | `~/local-projects/personal/NaturalReps` (outside OneDrive) |
| Context doc | `PROJECT_CONTEXT.md` |
| README hero image | `docs/screenshot.png` |
| Support email / version | `src/lib/app.ts` |
| App icons | `public/icon.svg`, `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png` |

## Workflow
- Edit locally → `npm test` → `git push` to `main` → **Vercel auto-deploys**.
- After changing `firestore.rules`: paste into Firebase console → Firestore → Rules → Publish.
- Local dev: `npm run dev` → http://localhost:3000

## Tech stack (plain)
TypeScript · Next.js 16 · Tailwind CSS v4 · Firebase Auth + Firestore (offline cache) · IndexedDB · Recharts · Vercel · GitHub.
