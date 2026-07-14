import Link from 'next/link';
import { ArrowRight, CheckCircle2, ClipboardCheck, FileSpreadsheet, ShieldCheck, Sparkles } from 'lucide-react';

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[var(--app-background)] px-5 py-6 text-[var(--primary-text)] sm:px-8">
      <div className="pointer-events-none absolute left-1/2 top-[-20rem] h-[36rem] w-[58rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(34,52,255,0.18),transparent_68%)]" />
      <nav aria-label="Primary" className="relative mx-auto flex max-w-7xl items-center justify-between">
        <Link href="/" className="flex items-center gap-3 rounded-xl">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary-blue)] shadow-[0_10px_24px_rgba(34,52,255,0.24)]">
            <Sparkles aria-hidden="true" className="h-4 w-4 text-white" />
          </span>
          <span className="text-base font-semibold tracking-[-0.03em]">PsyStat</span>
        </Link>
        <Link href="/workspace" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[rgba(17,28,46,0.6)] px-4 text-sm font-semibold text-[var(--primary-text)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--elevated-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--light-blue)]">
          Open workspace<ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </nav>

      <section className="relative mx-auto grid min-h-[calc(100vh-7rem)] max-w-7xl items-center gap-12 py-16 lg:grid-cols-[minmax(0,1fr)_28rem]">
        <div className="max-w-3xl">
          <div className="status-badge border-[rgba(137,217,255,0.18)] text-[var(--light-blue)]">
            <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />Private, browser-based workflow
          </div>
          <h1 className="mt-7 text-4xl font-semibold leading-[1.04] tracking-[-0.055em] text-[var(--primary-text)] sm:text-6xl lg:text-7xl">
            Questionnaire scoring, <span className="text-[var(--secondary-text)]">without the statistical software maze.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-[var(--secondary-text)] sm:text-lg sm:leading-8">
            Prepare psychology datasets, configure variables, apply transparent scoring rules, and export clean results through one focused workspace.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/workspace" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[var(--primary-blue)] bg-[var(--primary-blue)] px-6 text-sm font-semibold text-white shadow-[0_16px_36px_rgba(34,52,255,0.24)] transition-colors hover:border-[var(--blue-hover)] hover:bg-[var(--blue-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--light-blue)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--app-background)]">
              Start a new analysis<ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <span className="inline-flex h-12 items-center justify-center gap-2 px-3 text-sm text-[var(--secondary-text)]">
              <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-[var(--success)]" />No account or upload required
            </span>
          </div>
        </div>

        <div className="surface-card relative overflow-hidden p-3 shadow-[0_30px_80px_rgba(1,6,15,0.36)]">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-3">
            <div>
              <p className="text-xs font-semibold text-[var(--primary-text)]">Analysis workflow</p>
              <p className="mt-1 text-[0.65rem] text-[var(--muted-text)]">A clear path from file to scored data</p>
            </div>
            <span className="status-badge"><span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />Local</span>
          </div>
          <ol className="space-y-2 p-3">
            {[
              [FileSpreadsheet, 'Review your dataset', 'Catch missing cells and structural warnings'],
              [ClipboardCheck, 'Configure scoring', 'Set scale bounds, reverse items, and missing rules'],
              [CheckCircle2, 'Preview and export', 'Inspect every derived score before download'],
            ].map(([Icon, title, description], index) => {
              const StepIcon = Icon as typeof FileSpreadsheet;
              return (
                <li key={String(title)} className="flex gap-3 rounded-2xl border border-[var(--border)] bg-[rgba(7,16,28,0.38)] p-4">
                  <span className="data-value flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[rgba(137,217,255,0.18)] bg-[rgba(137,217,255,0.06)] text-xs font-semibold text-[var(--light-blue)]">0{index + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <StepIcon aria-hidden="true" className="h-4 w-4 text-[var(--secondary-text)]" />
                      <p className="text-sm font-semibold text-[var(--primary-text)]">{String(title)}</p>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-[var(--muted-text)]">{String(description)}</p>
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="mx-3 mb-3 rounded-xl border border-[rgba(99,250,142,0.16)] bg-[rgba(99,250,142,0.05)] px-3 py-2.5 text-xs text-[var(--success)]">
            Your original dataset stays unchanged.
          </div>
        </div>
      </section>
    </main>
  );
}
