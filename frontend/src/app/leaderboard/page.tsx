'use client';
import { useState } from 'react';
import Link from 'next/link';
import { LEADERBOARD, TIER_CONFIG, LeaderboardEntry } from '@/lib/mock-data';
import { formatCompact, formatBps } from '@/lib/utils';
type SK = 'composite' | 'alpha' | 'sharpe' | 'drawdown' | 'winRate';
const SORTS: { key: SK; label: string }[] = [{ key: 'composite', label: 'Overall' }, { key: 'alpha', label: 'Alpha' }, { key: 'sharpe', label: 'Sharpe' }, { key: 'drawdown', label: 'Min Drawdown' }, { key: 'winRate', label: 'Win Rate' }];
function sortE(e: LeaderboardEntry[], k: SK) {
  return [...e].sort((a, b) => k === 'drawdown' ? a.maxDrawdownBps - b.maxDrawdownBps : k === 'alpha' ? b.alphaBps - a.alphaBps : k === 'sharpe' ? b.sharpeRatio - a.sharpeRatio : k === 'winRate' ? b.winRate - a.winRate : b.compositeScore - a.compositeScore).map((x, i) => ({ ...x, rank: i + 1 }));
}
export default function LeaderboardPage() {
  const [sk, setSk] = useState<SK>('composite');
  const entries = sortE(LEADERBOARD, sk);
  const medals = ['🥇', '🥈', '🥉'];
  return (<div className="max-w-7xl mx-auto px-6 py-12">
    <div className="mb-4">
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-spectra-surface border border-spectra-border mb-6">
        <div className="w-1.5 h-1.5 rounded-full bg-spectra-amber animate-pulse" /><span className="text-xs font-medium text-spectra-text-dim tracking-wide">COMPUTED FROM ON-CHAIN RECEIPTS</span></div>
      <h1 className="font-display text-5xl italic mb-3">Strategy Leaderboard</h1>
      <p className="text-spectra-text-dim text-lg max-w-2xl">Alpha computed against 6.5% passive Kamino USDC lending baseline. All metrics from immutable on-chain receipts.</p>
    </div>
    <div className="flex items-center gap-2 mb-8 flex-wrap"><span className="text-xs text-spectra-text-muted mr-2">Rank by:</span>
      {SORTS.map(({ key, label }) => <button key={key} onClick={() => setSk(key)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${sk === key ? 'bg-spectra-accent/15 text-spectra-accent border border-spectra-accent/30' : 'bg-spectra-surface text-spectra-text-muted border border-spectra-border'}`}>{label}</button>)}
    </div>
    <div className="glass-card overflow-hidden">
      <div className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-spectra-border text-[10px] text-spectra-text-muted uppercase tracking-widest font-medium">
        <div className="col-span-1">#</div><div className="col-span-3">Strategy</div><div className="col-span-1 text-right">APY</div>
        <div className="col-span-1 text-right">Alpha</div><div className="col-span-1 text-right">Sharpe</div>
        <div className="col-span-1 text-right">Drawdown</div><div className="col-span-1 text-right">Win Rate</div>
        <div className="col-span-1 text-right">Consistency</div><div className="col-span-2 text-right">Score</div>
      </div>
      {entries.map((e, i) => { const t = TIER_CONFIG[e.fund.tier]; return (
        <Link key={e.fund.id} href={`/fund/${e.fund.id}`} className={`grid grid-cols-12 gap-4 px-6 py-5 items-center border-b border-spectra-border/50 group transition-all hover:bg-spectra-surface/50 animate-slide-up ${e.rank <= 3 ? 'bg-spectra-surface/30' : ''}`} style={{ animationDelay: `${i * 0.05}s`, opacity: 0 }}>
          <div className="col-span-1"><div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${e.rank <= 3 ? 'text-spectra-bg' : 'text-spectra-text-muted border border-spectra-border'}`}
            style={e.rank <= 3 ? { background: e.rank === 1 ? 'linear-gradient(135deg,#FFB547,#CC9038)' : e.rank === 2 ? 'linear-gradient(135deg,#C0C0C0,#808080)' : 'linear-gradient(135deg,#CD7F32,#8B4513)' } : { background: '#0D0D15' }}>{e.rank}</div></div>
          <div className="col-span-3"><div className="flex items-center gap-2 mb-0.5"><span className="font-medium group-hover:text-spectra-accent transition-colors">{e.fund.name}</span>
            <span className={`tier-badge text-[9px] py-0.5 px-2 ${t.class}`}>{t.icon} {t.label}</span></div>
            <span className="text-[10px] text-spectra-text-muted font-mono">{e.fund.creator} · {formatCompact(e.fund.tvl)} TVL · {e.fund.forkCount} forks</span></div>
          <div className="col-span-1 text-right text-sm font-medium text-spectra-accent">{e.fund.apy}%</div>
          <div className="col-span-1 text-right"><span className={`text-sm font-mono ${e.alphaBps > 0 ? 'text-spectra-accent' : 'text-spectra-danger'}`}>{e.alphaBps > 0 ? '+' : ''}{formatBps(e.alphaBps)}</span></div>
          <div className="col-span-1 text-right text-sm font-mono">{e.sharpeRatio.toFixed(2)}</div>
          <div className="col-span-1 text-right"><span className={`text-sm font-mono ${e.maxDrawdownBps < 500 ? 'text-spectra-accent' : e.maxDrawdownBps < 1500 ? 'text-spectra-amber' : 'text-spectra-danger'}`}>-{formatBps(e.maxDrawdownBps)}</span></div>
          <div className="col-span-1 text-right text-sm font-mono">{e.winRate}%</div>
          <div className="col-span-1 text-right"><div className="flex items-center justify-end gap-2">
            <div className="w-16 h-1.5 rounded-full bg-spectra-bg overflow-hidden"><div className="h-full rounded-full" style={{ width: `${e.consistencyScore}%`, backgroundColor: e.consistencyScore > 70 ? '#00E5A0' : e.consistencyScore > 40 ? '#FFB547' : '#FF5C5C' }}/></div>
            <span className="text-[10px] font-mono text-spectra-text-muted w-6 text-right">{e.consistencyScore}</span></div></div>
          <div className="col-span-2 text-right"><span className="text-lg font-display italic">{e.compositeScore}</span><span className="text-[10px] text-spectra-text-muted ml-1">pts</span></div>
        </Link>); })}
    </div>
    <div className="mt-8 glass-card p-6"><h3 className="font-display text-lg italic mb-3">How scores are computed</h3>
      <div className="grid md:grid-cols-3 gap-6 text-sm text-spectra-text-dim">
        <div><p className="text-spectra-accent font-medium mb-1">Alpha (30%)</p><p>Fund APY minus 6.5% passive Kamino USDC lending baseline.</p></div>
        <div><p className="text-spectra-accent font-medium mb-1">Sharpe Ratio (25%)</p><p>Risk-adjusted return from daily NAV changes.</p></div>
        <div><p className="text-spectra-accent font-medium mb-1">Drawdown + Win Rate + Consistency (45%)</p><p>Max loss, rebalance success rate, and return stability. All from on-chain receipts.</p></div>
      </div></div>
  </div>);
}
