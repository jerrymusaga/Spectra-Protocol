'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/marketplace', label: 'Marketplace' },
  { href: '/leaderboard', label: 'Leaderboard' },
  { href: '/fund/create', label: 'Create' },
  { href: '/dashboard', label: 'Dashboard' },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-spectra-bg/80 border-b border-spectra-border">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="relative">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-spectra-accent to-spectra-accent-dim flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 1L14 5V11L8 15L2 11V5L8 1Z" stroke="#06060B" strokeWidth="1.5" fill="none" />
                <path d="M8 5L11 7V11L8 13L5 11V7L8 5Z" fill="#06060B" />
              </svg>
            </div>
            <div className="absolute -inset-1 rounded-lg bg-spectra-accent/20 blur-md opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <span className="font-display text-xl italic tracking-tight">Spectra</span>
        </Link>

        {/* Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map(({ href, label }) => {
            const isActive = pathname === href || (href !== '/' && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'text-spectra-accent bg-spectra-accent-glow'
                    : 'text-spectra-text-dim hover:text-spectra-text hover:bg-spectra-surface'
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Wallet Button */}
        <button className="btn-primary text-xs px-4 py-2.5">
          Connect Wallet
        </button>
      </div>
    </header>
  );
}
