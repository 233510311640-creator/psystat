import Link from 'next/link';
import { ArrowRight, Calculator, Download, FileSpreadsheet, ShieldCheck, Sparkles } from 'lucide-react';

const footerLinks = [
  ['Privacy', '/privacy'], ['Methodology', '/methodology'], ['Limitations', '/limitations'],
  ['Help', '/help'], ['Beta feedback', '/beta-feedback'],
];

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[var(--app-background)] px-5 py-6 text-[var(--primary-text)] sm:px-8">
      <div className="pointer-events-none absolute left-1/2 top-[-20rem] h-[36rem] w-[58rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(34,52,255,0.18),transparent_68%)]" />
      <nav aria-label="Primary" className="relative mx-auto flex max-w-7xl items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-3 rounded-xl">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary-blue)] shadow-[0_10px_24px_rgba(34,52,255,0.24)]"><Sparkles aria-hidden="true" className="h-4 w-4 text-white" /></span>
          <span className="text-base font-semibold tracking-[-0.03em]">PsyStat</span>
          <span className="status-badge border-[rgba(137,217,255,0.25)] text-[var(--light-blue)]">Private Beta</span>
        </Link>
        <Link href="/workspace" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[rgba(17,28,46,0.6)] px-4 text-sm font-semibold transition-colors hover:bg-[var(--elevated-surface)]">
          Analyse a dataset<ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </nav>

      <section className="relative mx-auto grid max-w-7xl items-center gap-12 py-16 lg:min-h-[calc(100vh-12rem)] lg:grid-cols-[minmax(0,1fr)_28rem]">
        <div className="max-w-3xl">
          <p className="eyebrow">Questionnaire scoring and reliability</p>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.04] tracking-[-0.055em] sm:text-6xl lg:text-7xl">
            Transparent analysis for <span className="text-[var(--secondary-text)]">psychology questionnaires.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-[var(--secondary-text)] sm:text-lg sm:leading-8">
            Import a dataset, configure missing and reverse-scoring rules, create scale scores, inspect reliability, and export results—all in your browser.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/workspace" className="primary-link-button">Analyse a dataset<ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
            <a href="/examples/psystat-stress-example.csv" download className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-5 text-sm font-semibold hover:bg-[var(--elevated-surface)]">
              <Download aria-hidden="true" className="h-4 w-4" />Download example dataset
            </a>
          </div>
        </div>

        <div className="surface-card p-5 shadow-[0_30px_80px_rgba(1,6,15,0.36)] sm:p-6">
          <p className="eyebrow">Why PsyStat</p>
          <ul className="mt-5 space-y-4">
            {[
              [ShieldCheck, 'Processed locally', 'Questionnaire files are not uploaded to a PsyStat server.'],
              [FileSpreadsheet, 'Built for psychology questionnaires', 'A focused workflow for item scoring and reliability.'],
              [Calculator, 'Transparent calculations', 'Formulas, settings, warnings, and exports stay inspectable.'],
            ].map(([Icon, title, detail]) => {
              const TrustIcon = Icon as typeof ShieldCheck;
              return <li key={String(title)} className="flex gap-3 border-t border-[var(--border)] pt-4 first:border-0 first:pt-0">
                <TrustIcon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--light-blue)]" />
                <div><h2 className="text-sm font-semibold">{String(title)}</h2><p className="mt-1 text-xs leading-5 text-[var(--secondary-text)]">{String(detail)}</p></div>
              </li>;
            })}
          </ul>
        </div>
      </section>

      <aside className="relative mx-auto max-w-7xl rounded-2xl border border-[rgba(251,191,36,0.22)] bg-[rgba(251,191,36,0.05)] px-4 py-3 text-center text-xs leading-5 text-[var(--secondary-text)]">
        <strong className="text-[var(--warning)]">Private beta:</strong> PsyStat is currently in private beta. Verify results before using them in submitted academic work.
      </aside>

      <footer className="relative mx-auto mt-7 flex max-w-7xl flex-col gap-4 border-t border-[var(--border)] py-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[var(--muted-text)]">No account required. Avoid identifiable participant information.</p>
        <nav aria-label="Information" className="flex flex-wrap gap-x-5 gap-y-3">
          {footerLinks.map(([label, href]) => <Link key={href} href={href} className="text-xs font-semibold text-[var(--secondary-text)] hover:text-[var(--light-blue)]">{label}</Link>)}
        </nav>
      </footer>
    </main>
  );
}
