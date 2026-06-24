import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Request a Quote | PowerWash Pro',
  description: 'Get a free quote for professional power washing services.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
