import { PropsWithChildren } from 'react';

export function Layout({ children }: PropsWithChildren) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--app-background)]">
      <main className="flex-grow">
        {children}
      </main>
    </div>
  );
}
