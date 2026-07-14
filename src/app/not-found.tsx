import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--app-background)] p-6">
      <div className="surface-card max-w-md p-8 text-center">
        <p className="data-value text-sm font-semibold text-[var(--light-blue)]">404</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-[var(--primary-text)]">Page not found</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--secondary-text)]">The page you requested is not part of this PsyStat workspace.</p>
        <Link href="/" className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[var(--primary-blue)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--blue-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--light-blue)]">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />Back to PsyStat
        </Link>
      </div>
    </main>
  );
}
