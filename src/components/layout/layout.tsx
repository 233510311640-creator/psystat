import { PropsWithChildren } from 'react';

export function Layout({ children }: PropsWithChildren) {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <main className="flex-grow">
        {children}
      </main>
    </div>
  );
}