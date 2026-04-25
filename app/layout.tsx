import type { Metadata } from 'next';
import { Chakra_Petch } from 'next/font/google';
import './globals.css';

const chakraPetch = Chakra_Petch({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-chakra',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SOL Coin Flip — Premium Solana Game',
  description: 'Flip a coin on Solana. Wood-and-neon arcade casino game.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={chakraPetch.variable}>
      <body className="bg-[#08010f] antialiased">{children}</body>
    </html>
  );
}
