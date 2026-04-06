'use client';
import Link from 'next/link';
import { MOCK_FUNDS, TIER_CONFIG } from '@/lib/mock-data';
import { formatUsd, formatCompact } from '@/lib/utils';
const MY = MOCK_FUNDS.slice(0, 1), FORKS = MOCK_FUNDS.slice(1, 3);
export default function DashboardPage() {
  const totalDep = [...MY, ...FORKS].reduce((s, f) => s + f.tvl, 0);
  return (<div className="max-w-7xl mx-auto px-6 py-12">
    <h1 className="font-display text-5xl italic mb-3">Dashboard</h1>
    <p className="text-spectra-text-dim mb-10">Manage your vaults and forked positions.</p>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
      {[{ l: 'Total Deposited', v: formatUsd(totalDep), c: 'text-spectra-accent' },
        { l: 'Est. Earnings', v: formatUsd(Math.round(totalDep * 0.08)), c: 'text-spectra-accent' },
        { l: 'Fork Income', v: `${MY.reduce((s, f) => s + f.forkCount, 0)} USDC`, c: 'text-spectra-amber' },
        { l: 'Positions', v: String(MY.length + FORKS.length), c: 'text-spectra-text' },
      ].map(({ l, v, c }) => <div key={l} className="glass-card p-5"><p className={`text-2xl font-display italic ${c}`}>{v}</p>
        <p className="text-[10px] text-spectra-text-muted uppercase tracking-wider mt-1">{l}</p></div>)}
    </div>
    <section className="mb-12">
      <div className="flex items-center justify-between mb-6"><h2 className="font-display text-2xl italic">My Strategies</h2>
        <Link href="/fund/create" className="btn-primary text-xs px-4 py-2">+ New Strategy</Link></div>
      <div className="space-y-4">{MY.map(f => { const t = TIER_CONFIG[f.tier]; return (
        <Link key={f.id} href={`/fund/${f.id}`} className="glass-card p-6 flex items-center justify-between group block">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-spectra-accent/20 to-spectra-accent/5 flex items-center justify-center">
              <span className="text-spectra-accent font-display text-lg italic">{f.name[0]}</span></div>
            <div><div className="flex items-center gap-2"><h3 className="font-medium group-hover:text-spectra-accent transition-colors">{f.name}</h3>
              <span className={`tier-badge text-[10px] ${t.class}`}>{t.icon} {t.label}</span>
              {f.isPublished && <span className="text-[10px] px-2 py-0.5 rounded-full bg-spectra-accent/10 text-spectra-accent">Published</span>}</div>
              <p className="text-xs text-spectra-text-muted mt-0.5">{f.forkCount} forks · {f.rebalanceCount} receipts · {f.ageInDays}d</p></div></div>
          <div className="flex items-center gap-8">
            <div className="text-right"><p className="text-lg font-display italic">{formatCompact(f.tvl)}</p><p className="text-[10px] text-spectra-text-muted">TVL</p></div>
            <div className="text-right"><p className="text-lg font-display italic text-spectra-accent">{f.apy}%</p><p className="text-[10px] text-spectra-text-muted">APY</p></div>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-spectra-text-muted"><path d="M9 18l6-6-6-6"/></svg>
          </div></Link>); })}</div>
    </section>
    <section><h2 className="font-display text-2xl italic mb-6">Forked Positions</h2>
      <div className="space-y-4">{FORKS.map(f => { const t = TIER_CONFIG[f.tier]; const dep = Math.round(f.tvl * 0.15); return (
        <Link key={f.id} href={`/fund/${f.id}`} className="glass-card p-6 flex items-center justify-between group block">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#6082FF]/20 to-[#6082FF]/5 flex items-center justify-center">
              <span className="text-[#6082FF] font-display text-lg italic">{f.name[0]}</span></div>
            <div><div className="flex items-center gap-2"><h3 className="font-medium group-hover:text-spectra-accent transition-colors">{f.name}</h3>
              <span className={`tier-badge text-[10px] ${t.class}`}>{t.icon} {t.label}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#6082FF]/10 text-[#6082FF]">Forked</span></div>
              <p className="text-xs text-spectra-text-muted mt-0.5">by {f.creator} · Synced {f.rebalanceCount}x</p></div></div>
          <div className="flex items-center gap-8">
            <div className="text-right"><p className="text-lg font-display italic">{formatCompact(dep)}</p><p className="text-[10px] text-spectra-text-muted">Deposit</p></div>
            <div className="text-right"><p className="text-lg font-display italic text-spectra-accent">+{formatCompact(Math.round(dep * f.apy / 100))}</p><p className="text-[10px] text-spectra-text-muted">Earnings</p></div>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-spectra-text-muted"><path d="M9 18l6-6-6-6"/></svg>
          </div></Link>); })}</div>
    </section>
  </div>);
}
