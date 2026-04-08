'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { cn } from '@/lib/utils';
import { WalletModal } from '@/components/wallet/WalletModal';

const NAV = [
  { href: '/', label: 'Home' },
  { href: '/marketplace', label: 'Marketplace' },
  { href: '/leaderboard', label: 'Leaderboard' },
  { href: '/fund/create', label: 'Create' },
  { href: '/wallet', label: 'Wallet' },
  { href: '/dashboard', label: 'Dashboard' },
];

export function Navbar() {
  const p = usePathname();
  const { connected, publicKey, wallet, disconnect } = useWallet();
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const addr = publicKey?.toBase58();
  const shortAddr = addr ? `${addr.slice(0, 4)}...${addr.slice(-4)}` : '';

  return (
    <>
      <WalletModal open={showWalletModal} onClose={() => setShowWalletModal(false)} />
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-spectra-bg/80 border-b border-spectra-border">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-spectra-accent to-spectra-accent-dim flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 1L14 5V11L8 15L2 11V5L8 1Z" stroke="#06060B" strokeWidth="1.5" fill="none"/><path d="M8 5L11 7V11L8 13L5 11V7L8 5Z" fill="#06060B"/></svg>
            </div>
            <span className="font-display text-xl italic tracking-tight">Spectra</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {NAV.map(({ href, label }) => {
              const active = p === href || (href !== '/' && p.startsWith(href));
              return (
                <Link key={href} href={href}
                  className={cn(
                    'px-4 py-2 rounded-lg text-sm font-medium transition-all',
                    active
                      ? 'text-spectra-accent bg-spectra-accent-glow'
                      : 'text-spectra-text-dim hover:text-spectra-text hover:bg-spectra-surface'
                  )}>
                  {label}
                </Link>
              );
            })}
          </nav>

          {/* Wallet button */}
          {connected ? (
            <div className="relative">
              <button onClick={() => setShowDropdown(!showDropdown)}
                className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-spectra-surface border border-spectra-border-light hover:border-spectra-accent/30 transition-all">
                <div className="w-2 h-2 rounded-full bg-spectra-accent animate-pulse-glow" />
                <span className="text-xs font-mono text-spectra-text-dim">{shortAddr}</span>
                {wallet?.adapter.icon && (
                  <img src={wallet.adapter.icon} alt="" width={16} height={16} className="rounded-sm" />
                )}
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`text-spectra-text-muted transition-transform ${showDropdown ? 'rotate-180' : ''}`}><path d="M6 9l6 6 6-6"/></svg>
              </button>

              {showDropdown && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowDropdown(false)} />
                  <div className="absolute right-0 top-full mt-2 w-56 z-50 glass-card p-2 border-spectra-border-light animate-fade-in" style={{ opacity: 1 }}>
                    <Link href="/wallet" onClick={() => setShowDropdown(false)}
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm hover:bg-spectra-surface transition-colors">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-spectra-accent"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M16 12h.01"/></svg>
                      Wallet Center
                    </Link>
                    <Link href="/dashboard" onClick={() => setShowDropdown(false)}
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm hover:bg-spectra-surface transition-colors">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-spectra-text-muted"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
                      Dashboard
                    </Link>
                    <a href={`https://solscan.io/account/${addr}?cluster=devnet`} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm hover:bg-spectra-surface transition-colors text-spectra-text-dim">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                      View on Solscan
                    </a>
                    <div className="h-px bg-spectra-border my-1" />
                    <button onClick={() => { disconnect(); setShowDropdown(false); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm hover:bg-spectra-surface transition-colors text-spectra-danger">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>
                      Disconnect
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <button onClick={() => setShowWalletModal(true)} className="btn-primary text-xs px-4 py-2.5">
              Connect Wallet
            </button>
          )}
        </div>
      </header>
    </>
  );
}
