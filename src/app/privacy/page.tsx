import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { SUPPORT_EMAIL } from "@/lib/app";

export const metadata: Metadata = { title: "Privacy policy — NaturalReps" };

export default function Privacy() {
  return (
    <LegalPage title="Privacy policy" updated="16 December 2026">
      <p>
        NaturalReps is a workout and nutrition log. This policy explains what we store, why, and your choices. We don&apos;t sell your data
        and there are no ads.
      </p>

      <h2>What we store</h2>
      <ul>
        <li>Account: your email address and sign-in method (email/password or Google).</li>
        <li>Workouts you log: exercises, sets, weights, reps, duration, and any name or notes you add.</li>
        <li>Nutrition you log: protein, water and, if you turn them on, carbs, fibre and calories, plus your goals.</li>
        <li>Profile (only if you set one up): username, display name, optional photo, and your friends list.</li>
        <li>On your device only: app preferences, custom exercise names and an in-progress workout.</li>
      </ul>

      <h2>How it&apos;s used</h2>
      <p>
        Only to run the app: show your history and progress, sync between your devices, and show your workouts to friends you&apos;ve
        accepted. What you say or type to log a workout is understood on your device — it isn&apos;t sent to any AI service.
      </p>

      <h2>Who can see it</h2>
      <ul>
        <li>Your workouts and nutrition are private to your account.</li>
        <li>
          If sharing is on, accepted friends can see your new workouts (not your notes). Anyone signed in who knows your username can see
          your username, display name and photo so they can send a friend request.
        </li>
        <li>
          Data is stored with Google Firebase (authentication and database), which processes it on our behalf. Voice input uses your
          browser&apos;s or phone&apos;s built-in speech recognition, which may be provided by Apple or Google.
        </li>
      </ul>

      <h2>Your choices</h2>
      <ul>
        <li>Turn workout sharing off at any time in Settings.</li>
        <li>Export everything as a file: Settings → Your data → Export my data.</li>
        <li>Delete your account and all data permanently: Settings → Your data → Delete account.</li>
      </ul>

      <h2>Security</h2>
      <p>
        Data is encrypted in transit (HTTPS). Database rules ensure only you can read or change your private data, and only accepted
        friends can read what you share.
      </p>

      <h2>Contact</h2>
      <p>
        Questions or requests: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </p>
    </LegalPage>
  );
}
