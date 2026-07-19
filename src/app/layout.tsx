import { Layout } from '@/components/layout/layout';
import { Analytics } from '@vercel/analytics/react';
import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    default: 'PsyStat',
    template: '%s | PsyStat',
  },
  description: 'Psychology statistics without the complicated software',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <Layout>
          {children}
        </Layout>
        <Analytics />
      </body>
    </html>
  );
}
