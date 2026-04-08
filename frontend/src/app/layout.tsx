import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/shared/Navbar';
import { WalletProvider } from '@/providers/WalletProvider';

export const metadata: Metadata = {
  title: 'Spectra Protocol — Verifiable Strategy Vaults',
  description: 'On-chain strategy vaults with verifiable execution on Solana',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="grain">
        <WalletProvider>
          <div className="relative z-10 min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-spectra-border py-8 px-6">
              <div className="max-w-7xl mx-auto flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-spectra-accent animate-pulse-glow" />
                  <span className="font-display text-lg italic text-spectra-text-dim">Spectra</span>
                </div>
                <p className="text-xs text-spectra-text-muted font-body">Every decision on-chain. Every track record real.</p>
              </div>
            </footer>
          </div>
        </WalletProvider>
      </body>
    </html>
  );
}
