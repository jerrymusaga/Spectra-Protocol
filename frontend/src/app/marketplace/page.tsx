'use client';
import { useState } from 'react';
import { MOCK_FUNDS, Tier, TIER_CONFIG } from '@/lib/mock-data';
import { StrategyCard } from '@/components/marketplace/StrategyCard';
const TIERS: (Tier | 'all')[] = ['all', 'elite', 'battle-tested', 'proven', 'unverified'];
export default function MarketplacePage() {
  const [tier, setTier] = useState<Tier | 'all'>('all');
  const [sort, setSort] = useState('apy');
  const [q, setQ] = useState('');
  const funds = MOCK_FUNDS.filter(f => tier === 'all' || f.tier === tier)
    .filter(f => f.name.toLowerCase().includes(q.toLowerCase()) || f.description.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => sort === 'apy' ? b.apy - a.apy : sort === 'tvl' ? b.tvl - a.tvl : sort === 'forks' ? b.forkCount - a.forkCount : a.ageInDays - b.ageInDays);
  return (<div className="max-w-7xl mx-auto px-6 py-12">
    <div className="mb-10"><h1 className="font-display text-5xl italic mb-3">Strategy Marketplace</h1>
      <p className="text-spectra-text-dim text-lg">Real Kamino + Jupiter integrations. Verified on-chain receipts.</p></div>
    <div className="flex flex-col md:flex-row gap-4 mb-8">
      <input type="text" placeholder="Search strategies..." value={q} onChange={e => setQ(e.target.value)} className="input-field flex-1" />
      <div className="flex items-center gap-2">{TIERS.map(t => (
        <button key={t} onClick={() => setTier(t)} className={`px-3 py-2 rounded-lg text-xs font-medium transition-all ${tier === t ? 'bg-spectra-accent/15 text-spectra-accent border border-spectra-accent/30' : 'bg-spectra-surface text-spectra-text-muted border border-spectra-border hover:border-spectra-border-light'}`}>
          {t === 'all' ? 'All' : TIER_CONFIG[t].label}</button>))}</div>
      <select value={sort} onChange={e => setSort(e.target.value)} className="input-field w-auto min-w-[160px]">
        <option value="apy">Highest APY</option><option value="tvl">Highest TVL</option><option value="forks">Most Forked</option><option value="newest">Newest</option>
      </select>
    </div>
    <p className="text-sm text-spectra-text-muted mb-6">{funds.length} strategies found</p>
    <div className="grid md:grid-cols-2 gap-6">{funds.map((f, i) => <StrategyCard key={f.id} fund={f} index={i} />)}</div>
    {funds.length === 0 && <div className="text-center py-20"><p className="text-spectra-text-muted text-lg">No strategies match your filters.</p></div>}
  </div>);
}
