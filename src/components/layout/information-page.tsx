import Link from 'next/link';
import { ArrowLeft, ShieldCheck, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';

interface InformationPageProps {
  eyebrow: string;
  title: string;
  introduction: string;
  children: ReactNode;
}

export function InformationPage({ eyebrow, title, introduction, children }: InformationPageProps) {
  return (
    <main className="min-h-screen bg-[var(--app-background)] px-4 py-5 text-[var(--primary-text)] sm:px-7 sm:py-7">
      <nav aria-label="Primary" className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-3 rounded-xl">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary-blue)]">
            <Sparkles aria-hidden="true" className="h-4 w-4 text-white" />
          </span>
          <span className="font-semibold">PsyStat</span>
          <span className="status-badge border-[rgba(137,217,255,0.25)] text-[var(--light-blue)]">Private Beta</span>
        </Link>
        <Link href="/workspace" className="inline-flex min-h-10 items-center rounded-xl border border-[var(--border)] px-4 text-sm font-semibold hover:bg-[var(--elevated-surface)]">
          Analyse a dataset
        </Link>
      </nav>

      <article className="mx-auto max-w-5xl py-12 sm:py-16">
        <header className="max-w-3xl">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">{title}</h1>
          <p className="mt-5 text-base leading-7 text-[var(--secondary-text)] sm:text-lg">{introduction}</p>
        </header>

        <div className="info-content mt-10 space-y-6">{children}</div>

        <footer className="mt-12 flex flex-col gap-4 border-t border-[var(--border)] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--light-blue)]">
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />Back to PsyStat
          </Link>
          <p className="flex max-w-xl items-start gap-2 text-xs leading-5 text-[var(--muted-text)]">
            <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" />
            PsyStat is currently in private beta. Verify results before using them in submitted academic work.
          </p>
        </footer>
      </article>
    </main>
  );
}
