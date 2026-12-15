import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { SUPPORT_EMAIL } from "@/lib/app";

export const metadata: Metadata = { title: "Terms of use — NaturalReps" };

export default function Terms() {
  return (
    <LegalPage title="Terms of use" updated="16 December 2026">
      <p>By using NaturalReps you agree to these terms. They&apos;re short on purpose.</p>

      <h2>Not medical advice</h2>
      <p>
        NaturalReps is a logging tool. Numbers like estimated one-rep max and nutrition totals are estimates. Talk to a qualified
        professional before starting a training or nutrition programme, and stop if something hurts.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>Keep your sign-in details safe; you&apos;re responsible for activity on your account.</li>
        <li>You own what you log. You give us permission to store it and show it to friends you choose to share with.</li>
      </ul>

      <h2>Be decent</h2>
      <ul>
        <li>Don&apos;t use usernames, names or photos that are offensive or impersonate someone.</li>
        <li>Don&apos;t try to access other people&apos;s data or disrupt the service.</li>
      </ul>
      <p>We may remove content or suspend accounts that break these rules.</p>

      <h2>The service</h2>
      <p>
        The app is provided &ldquo;as is&rdquo;. We work to keep it reliable and your data safe, but can&apos;t guarantee it will always be
        available or error-free. Export your data any time from Settings. We may update these terms; we&apos;ll note the date above.
      </p>

      <h2>Contact</h2>
      <p>
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
      </p>
    </LegalPage>
  );
}
