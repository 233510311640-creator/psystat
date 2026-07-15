import Link from 'next/link';
import { CircleHelp } from 'lucide-react';

export function HelpLink({ children, anchor }: { children: React.ReactNode; anchor?: string }) {
  return (
    <Link href={`/help${anchor ? `#${anchor}` : ''}`} className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--light-blue)] underline decoration-[rgba(137,217,255,0.35)] underline-offset-4">
      <CircleHelp aria-hidden="true" className="h-3.5 w-3.5" />{children}
    </Link>
  );
}
