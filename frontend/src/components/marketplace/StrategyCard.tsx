'use client';

import Link from 'next/link';
import { FundData, TIER_CONFIG } from '@/lib/mock-data';
import { formatCompact, formatBps } from '@/lib/utils';

interface StrategyCardProps {
  fund: FundData;
  index?: number;
}

export function StrategyCard({ fund, index = 0 }: StrategyCardProps) {
  const tierInfo = TIER_CONFIG[fund.tier];

  return (
    <Link
      href={`/fund/${fund.id}`}
      className="glass-card p-6 block group animate-slide-up"
      style={{ animationDelay: `${index * 0.1}s`, opacity: 0 }}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1.5">
            <h3 className="font-display text-xl italic group-hover:text-spectra-accent transition-colors">
              {fund.name}
            </h3>
            <span className={`tier-badge ${tierInfo.class}`}>
              {tierInfo.icon} {tierInfo.label}
            </span>
          </div>
          <p className="text-xs text-spectra-text-muted font-mono">
            by {fund.creator} · {fund.ageInDays}d old
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-display italic text-spectra-accent">{fund.apy}%</p>
          <p className="text-[10px] text-spectra-text-muted uppercase tracking-wider">APY</p>
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-spectra-text-dim leading-relaxed mb-5 line-clamp-2">
        {fund.description}
      </p>

      {/* Allocation bar */}
      <div className="mb-5">
        <div className="flex h-2 rounded-full overflow-hidden bg-spectra-bg gap-px">
          {fund.allocations.filter(a => a.allocationBps > 0).map((alloc, i) => (
            <div
              key={i}
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${alloc.allocationBps / 100}%`,
                backgroundColor: alloc.color,
                opacity: 0.8,
              }}
            />
          ))}
        </div>
        <div className="flex items-center gap-4 mt-2">
          {fund.allocations.filter(a => a.allocationBps > 0).map((alloc, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: alloc.color }} />
              <span className="text-[10px] text-spectra-text-muted">
                {alloc.venue} {formatBps(alloc.allocationBps)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Stats row */}
      <div className="flex items-center justify-between pt-4 border-t border-spectra-border">
        <Stat label="TVL" value={formatCompact(fund.tvl)} />
        <Stat label="Forks" value={fund.forkCount.toString()} />
        <Stat label="Receipts" value={fund.rebalanceCount.toString()} />
        <Stat label="Fee" value={`${fund.performanceFee}%`} />
      </div>
    </Link>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <p className="text-sm font-medium text-spectra-text">{value}</p>
      <p className="text-[10px] text-spectra-text-muted uppercase tracking-wider mt-0.5">{label}</p>
    </div>
  );
}
