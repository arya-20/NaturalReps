import Link from "next/link";

export default function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main className="px-5 pb-16 pt-[calc(env(safe-area-inset-top)+1.25rem)]">
      <Link href="/" className="chip mb-6 inline-flex">
        ← Back
      </Link>
      <h1 className="display text-[32px] leading-tight">{title}</h1>
      <p className="mt-1 text-sm text-muted">Last updated {updated}</p>
      <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-text/90 [&_h2]:mt-7 [&_h2]:text-[17px] [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_a]:text-accent">
        {children}
      </div>
    </main>
  );
}
