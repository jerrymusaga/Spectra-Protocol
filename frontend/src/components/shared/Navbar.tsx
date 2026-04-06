'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
const NAV = [{ href: '/', label: 'Home' }, { href: '/marketplace', label: 'Marketplace' }, { href: '/leaderboard', label: 'Leaderboard' }, { href: '/fund/create', label: 'Create' }, { href: '/dashboard', label: 'Dashboard' }];
export function Navbar() {
  const p = usePathname();
  return (<header className="sticky top-0 z-50 backdrop-blur-xl bg-spectra-bg/80 border-b border-spectra-border">
    <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
      <Link href="/" className="flex items-center gap-3 group">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-spectra-accent to-spectra-accent-dim flex items-center justify-center">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 1L14 5V11L8 15L2 11V5L8 1Z" stroke="#06060B" strokeWidth="1.5" fill="none"/><path d="M8 5L11 7V11L8 13L5 11V7L8 5Z" fill="#06060B"/></svg>
        </div><span className="font-display text-xl italic tracking-tight">Spectra</span>
      </Link>
      <nav className="hidden md:flex items-center gap-1">{NAV.map(({ href, label }) => {
        const active = p === href || (href !== '/' && p.startsWith(href));
        return <Link key={href} href={href} className={cn('px-4 py-2 rounded-lg text-sm font-medium transition-all', active ? 'text-spectra-accent bg-spectra-accent-glow' : 'text-spectra-text-dim hover:text-spectra-text hover:bg-spectra-surface')}>{label}</Link>;
      })}</nav>
      <button className="btn-primary text-xs px-4 py-2.5">Connect Wallet</button>
    </div></header>);
}
