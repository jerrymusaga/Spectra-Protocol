'use client';
import Link from 'next/link';
import { FundData, TIER_CONFIG } from '@/lib/mock-data';
import { formatCompact, formatBps } from '@/lib/utils';
export function StrategyCard({ fund, index = 0 }: { fund: FundData; index?: number }) {
  const tier = TIER_CONFIG[fund.tier];
  return (<Link href={`/fund/${fund.id}`} className="glass-card p-6 block group animate-slide-up" style={{ animationDelay: `${index * 0.1}s`, opacity: 0 }}>
    <div className="flex items-start justify-between mb-5">
      <div><div className="flex items-center gap-3 mb-1.5">
        <h3 className="font-display text-xl italic group-hover:text-spectra-accent transition-colors">{fund.name}</h3>
        <span className={`tier-badge ${tier.class}`}>{tier.icon} {tier.label}</span>
      </div><p className="text-xs text-spectra-text-muted font-mono">by {fund.creator} · {fund.ageInDays}d</p></div>
      <div className="text-right"><p className="text-2xl font-display italic text-spectra-accent">{fund.apy}%</p><p className="text-[10px] text-spectra-text-muted uppercase tracking-wider">APY</p></div>
    </div>
    <p className="text-sm text-spectra-text-dim leading-relaxed mb-5 line-clamp-2">{fund.description}</p>
    <div className="mb-5"><div className="flex h-2 rounded-full overflow-hidden bg-spectra-bg gap-px">
      {fund.allocations.filter(a => a.allocationBps > 0).map((a, i) => <div key={i} className="h-full rounded-full" style={{ width: `${a.allocationBps/100}%`, backgroundColor: a.color, opacity: 0.8 }}/>)}
    </div><div className="flex items-center gap-4 mt-2">{fund.allocations.filter(a => a.allocationBps > 0).map((a, i) =>
      <div key={i} className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full" style={{ backgroundColor: a.color }}/><span className="text-[10px] text-spectra-text-muted">{a.venue} {formatBps(a.allocationBps)}</span></div>
    )}</div></div>
    <div className="flex items-center justify-between pt-4 border-t border-spectra-border">
      {[{ l: 'TVL', v: formatCompact(fund.tvl) }, { l: 'Forks', v: String(fund.forkCount) }, { l: 'Receipts', v: String(fund.rebalanceCount) }, { l: 'Fee', v: `${fund.performanceFee}%` }].map(({ l, v }) =>
        <div key={l} className="text-center"><p className="text-sm font-medium">{v}</p><p className="text-[10px] text-spectra-text-muted uppercase tracking-wider mt-0.5">{l}</p></div>
      )}
    </div>
  </Link>);
}
