'use client';
import { useParams, useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useWallet } from '@solana/wallet-adapter-react';
import { MOCK_FUNDS, TIER_CONFIG, SIGNAL_LABELS, LEADERBOARD } from '@/lib/mock-data';
import { formatCompact, formatUsd, formatBps, formatTimeAgo } from '@/lib/utils';
import { TransactionBuilder } from '@/components/wallet/TransactionBuilder';
import { ShareStrategy } from '@/components/wallet/ShareStrategy';
import { WalletModal } from '@/components/wallet/WalletModal';
import { parseActionFromUrl, generateSolflareDeepLink } from '@/lib/deep-links';

export default function FundDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const { connected } = useWallet();

  const fund = MOCK_FUNDS.find(f => f.id === params.fundId);
  const lb = LEADERBOARD.find(e => e.fund.id === params.fundId);

  const [showTxBuilder, setShowTxBuilder] = useState(false);
  const [txAction, setTxAction] = useState<'deposit' | 'withdraw' | 'fork'>('deposit');
  const [showShare, setShowShare] = useState(false);
  const [showConnect, setShowConnect] = useState(false);
  const [defaultAmount, setDefaultAmount] = useState<number | undefined>();

  // Handle deep link params
  useEffect(() => {
    const { action, amount } = parseActionFromUrl(searchParams);
    if (action && (action === 'deposit' || action === 'fork' || action === 'withdraw')) {
      setTxAction(action);
      if (amount) setDefaultAmount(amount);
      if (connected) {
        setShowTxBuilder(true);
      } else {
        setShowConnect(true);
      }
    }
  }, [searchParams, connected]);

  if (!fund) return (
    <div className="max-w-7xl mx-auto px-6 py-20 text-center">
      <h2 className="font-display text-3xl italic text-spectra-text-dim">Fund not found</h2>
      <Link href="/marketplace" className="btn-secondary mt-6 inline-block">← Marketplace</Link>
    </div>
  );

  const tier = TIER_CONFIG[fund.tier];
  const nav = fund.navHistory;
  const maxN = Math.max(...nav.map(d => d.nav)), minN = Math.min(...nav.map(d => d.nav)), range = maxN - minN || 1;

  const handleAction = (action: 'deposit' | 'withdraw' | 'fork') => {
    if (!connected) {
      setTxAction(action);
      setShowConnect(true);
      return;
    }
    setTxAction(action);
    setDefaultAmount(undefined);
    setShowTxBuilder(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <WalletModal open={showConnect} onClose={() => setShowConnect(false)} />
      <ShareStrategy fundId={fund.id} fundName={fund.name} open={showShare} onClose={() => setShowShare(false)} />

      <Link href="/marketplace" className="text-sm text-spectra-text-muted hover:text-spectra-accent transition-colors mb-6 inline-block">← Marketplace</Link>

      {/* Header */}
      <div className="flex flex-col md:flex-row items-start justify-between gap-6 mb-10">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="font-display text-4xl md:text-5xl italic">{fund.name}</h1>
            <span className={`tier-badge ${tier.class} text-sm`}>{tier.icon} {tier.label}</span>
            {lb && <span className="tier-badge bg-spectra-amber/10 text-spectra-amber border border-spectra-amber/20">#{lb.rank} Ranked</span>}
          </div>
          <p className="text-spectra-text-muted font-mono text-sm">by {fund.creator} · {fund.ageInDays}d old</p>
          <p className="text-spectra-text-dim mt-3 max-w-xl">{fund.description}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => handleAction('fork')} className="btn-primary flex items-center gap-2">
            <span>⑂</span> Fork Strategy
          </button>
          <button onClick={() => handleAction('deposit')} className="btn-secondary flex items-center gap-2">
            <span>↓</span> Deposit
          </button>
          <button onClick={() => setShowShare(true)}
            className="px-3 py-3 rounded-xl border border-spectra-border hover:border-spectra-accent/30 transition-all"
            title="Share & Deep Link">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-spectra-text-muted">
              <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Transaction Builder Overlay */}
      {showTxBuilder && (
        <div className="mb-10 max-w-lg">
          <TransactionBuilder
            action={txAction}
            fundId={fund.id}
            fundName={fund.name}
            defaultAmount={defaultAmount}
            onComplete={() => setShowTxBuilder(false)}
            onCancel={() => setShowTxBuilder(false)}
          />
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 mb-10">
        {[{ l: 'TVL', v: formatUsd(fund.tvl), a: true }, { l: 'APY', v: `${fund.apy}%`, a: true },
          { l: 'Rank', v: lb ? `#${lb.rank}` : '—' }, { l: 'Alpha', v: lb ? `${lb.alphaBps > 0 ? '+' : ''}${(lb.alphaBps/100).toFixed(1)}%` : '—', a: lb ? lb.alphaBps > 0 : false },
          { l: 'Receipts', v: String(fund.rebalanceCount) }, { l: 'cNFT Proofs', v: String(fund.rebalanceCount) },
          { l: 'Forks', v: String(fund.forkCount) }, { l: 'Perf. Fee', v: `${fund.performanceFee}%` },
        ].map(({ l, v, a }) => <div key={l} className="glass-card p-4">
          <p className={`text-2xl font-display italic ${a ? 'text-spectra-accent' : 'text-spectra-text'}`}>{v}</p>
          <p className="text-[10px] text-spectra-text-muted uppercase tracking-wider mt-1">{l}</p>
        </div>)}
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {/* NAV Chart */}
          <div className="glass-card p-6">
            <h3 className="font-display text-xl italic mb-6">Fund Performance (NAV)</h3>
            <div className="relative h-64">
              <svg viewBox={`0 0 ${nav.length * 8} 200`} className="w-full h-full" preserveAspectRatio="none">
                <defs><linearGradient id="ng" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00E5A0" stopOpacity="0.3"/><stop offset="100%" stopColor="#00E5A0" stopOpacity="0"/></linearGradient></defs>
                <path d={`M 0 200 ${nav.map((d, i) => `L ${i*8} ${200-((d.nav-minN)/range)*180}`).join(' ')} L ${(nav.length-1)*8} 200 Z`} fill="url(#ng)"/>
                <path d={nav.map((d, i) => `${i===0?'M':'L'} ${i*8} ${200-((d.nav-minN)/range)*180}`).join(' ')} fill="none" stroke="#00E5A0" strokeWidth="2" strokeLinecap="round"/>
                {fund.receipts.slice(0, 5).map((r, i) => {
                  const di = Math.floor((Date.now()/1000-r.timestamp)/86400);
                  const idx = Math.max(0, nav.length-1-di); if (idx >= nav.length) return null;
                  const x = idx * 8, y = 200-((nav[idx]?.nav-minN)/range)*180;
                  return <g key={i}><circle cx={x} cy={y} r="4" fill="#FFB547" stroke="#06060B" strokeWidth="2"/></g>;
                })}
              </svg>
              <div className="absolute top-0 left-0 h-full flex flex-col justify-between text-[10px] text-spectra-text-muted font-mono pointer-events-none">
                <span>{formatCompact(maxN)}</span><span>{formatCompact(minN)}</span>
              </div>
            </div>
            <div className="flex items-center gap-4 mt-4 text-xs text-spectra-text-muted">
              <div className="flex items-center gap-1.5"><div className="w-3 h-0.5 bg-spectra-accent rounded-full"/><span>Fund NAV</span></div>
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-spectra-amber"/><span>Rebalance events</span></div>
            </div>
          </div>

          {/* Signal Rules */}
          <div className="glass-card p-6">
            <h3 className="font-display text-xl italic mb-5">Signal Rules</h3>
            <div className="space-y-3">{fund.signalRules.map((rule, i) => (
              <div key={i} className={`flex items-start gap-4 p-4 rounded-xl border ${rule.isActive ? 'bg-spectra-surface border-spectra-border-light' : 'bg-spectra-bg border-spectra-border opacity-50'}`}>
                <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${rule.isActive ? 'bg-spectra-accent' : 'bg-spectra-text-muted'}`}/>
                <div className="flex-1"><p className="text-sm font-medium mb-1">{rule.label}</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-spectra-bg border border-spectra-border text-spectra-text-muted font-mono">{SIGNAL_LABELS[rule.signalType]}</span>
                    <span className="text-[10px] text-spectra-text-muted font-mono">{rule.operator === 'gt' ? '>' : '<'} {formatBps(Math.abs(rule.thresholdBps))}</span>
                  </div></div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full ${rule.isActive ? 'bg-spectra-accent/10 text-spectra-accent' : 'bg-spectra-border text-spectra-text-muted'}`}>{rule.isActive ? 'Active' : 'Paused'}</span>
              </div>))}</div>
          </div>
        </div>

        <div className="space-y-6">
          {/* Allocation Donut */}
          <div className="glass-card p-6">
            <h3 className="font-display text-xl italic mb-5">Current Allocation</h3>
            <div className="relative w-48 h-48 mx-auto mb-6">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                {(() => { let off = 0; return fund.allocations.filter(a => a.allocationBps > 0).map((a, i) => {
                  const pct = a.allocationBps / 100, circ = 2 * Math.PI * 40, dash = (pct / 100) * circ, gap = circ - dash, co = off; off += pct;
                  return <circle key={i} cx="50" cy="50" r="40" fill="none" stroke={a.color} strokeWidth="12" strokeDasharray={`${dash} ${gap}`} strokeDashoffset={-(co/100)*circ} strokeLinecap="round" opacity="0.85"/>;
                }); })()}
              </svg>
              <div className="absolute inset-0 flex items-center justify-center flex-col">
                <span className="font-display text-2xl italic">{formatCompact(fund.tvl)}</span><span className="text-[10px] text-spectra-text-muted uppercase">TVL</span>
              </div>
            </div>
            <div className="space-y-3">{fund.allocations.filter(a => a.allocationBps > 0).map((a, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm" style={{ backgroundColor: a.color }}/><span className="text-sm text-spectra-text-dim">{a.venue}</span></div>
                <div className="text-right"><span className="text-sm font-medium">{formatBps(a.allocationBps)}</span><span className="text-xs text-spectra-text-muted ml-2">{a.apy}%</span></div>
              </div>))}</div>
          </div>

          {/* Deep link / Share card */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#FC9C1C]/10 border border-[#FC9C1C]/20 flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FC9C1C" strokeWidth="2"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg>
              </div>
              <div>
                <h3 className="font-display text-lg italic">Share & Deep Link</h3>
                <p className="text-[10px] text-spectra-text-muted">Solflare in-app browser + QR</p>
              </div>
            </div>
            <p className="text-xs text-spectra-text-dim mb-4">Share this strategy with Solflare deep links. Recipients can deposit or fork directly from the link.</p>
            <div className="flex gap-2">
              <button onClick={() => setShowShare(true)}
                className="btn-secondary text-xs flex-1 py-2">Share Links</button>
              <a href={generateSolflareDeepLink('browse', { url: `${typeof window !== 'undefined' ? window.location.origin : ''}/fund/${fund.id}` })}
                target="_blank" rel="noopener noreferrer"
                className="px-3 py-2 rounded-xl text-xs font-medium border border-[#FC9C1C]/30 text-[#FC9C1C] hover:border-[#FC9C1C]/50 transition-all text-center flex-1">
                Open in Solflare
              </a>
            </div>
          </div>

          {/* cNFT Collection */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-spectra-amber/10 border border-spectra-amber/20 flex items-center justify-center">
                <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><path d="M8 1L14 5V11L8 15L2 11V5L8 1Z" stroke="#FFB547" strokeWidth="1.5" fill="none"/><circle cx="8" cy="8" r="2" fill="#FFB547"/></svg>
              </div><div><h3 className="font-display text-lg italic">Receipt NFT Collection</h3><p className="text-[10px] text-spectra-text-muted">Compressed NFTs · Bubblegum</p></div>
            </div>
            <p className="text-xs text-spectra-text-dim mb-4">Every rebalance mints a cNFT — portable, verifiable proof of each decision.</p>
            <div className="grid grid-cols-4 gap-2 mb-4">{fund.receipts.slice(0, 8).map((_, i) => (
              <div key={i} className="aspect-square rounded-lg bg-spectra-bg border border-spectra-border flex flex-col items-center justify-center p-2 hover:border-spectra-amber/40 transition-colors cursor-pointer">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M8 1L14 5V11L8 15L2 11V5L8 1Z" stroke="#FFB547" strokeWidth="1" fill="none"/><circle cx="8" cy="8" r="1.5" fill="#FFB547"/></svg>
                <span className="text-[8px] font-mono text-spectra-text-muted">#{i}</span>
              </div>))}</div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-spectra-text-muted">{fund.rebalanceCount} total</span><span className="text-spectra-amber font-mono text-[10px]">View on Explorer →</span></div>
          </div>

          {/* Receipt Feed */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-xl italic">Receipt Feed</h3>
              <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-spectra-accent animate-pulse"/><span className="text-[10px] text-spectra-text-muted">LIVE</span></div>
            </div>
            <div className="space-y-0 max-h-[400px] overflow-y-auto pr-2">{fund.receipts.map((r) => (
              <div key={r.id} className="receipt-card">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-spectra-accent uppercase tracking-wider">{r.actionType}</span>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-spectra-amber/10 border border-spectra-amber/20">
                      <svg width="8" height="8" viewBox="0 0 16 16" fill="none"><path d="M8 1L14 5V11L8 15L2 11V5L8 1Z" stroke="#FFB547" strokeWidth="1.5" fill="none"/></svg>
                      <span className="text-[8px] font-mono text-spectra-amber">cNFT</span></span>
                  </div>
                  <span className="text-[10px] text-spectra-text-muted">{formatTimeAgo(r.timestamp)}</span>
                </div>
                <p className="text-sm text-spectra-text-dim mb-1"><span className="text-spectra-amber font-medium">{SIGNAL_LABELS[r.signalType]}</span> triggered at {formatBps(Math.abs(r.signalValue))}</p>
                <p className="text-[10px] text-spectra-text-dim mb-1">{r.venueDetails}</p>
                <p className="text-[10px] text-spectra-text-muted font-mono">NAV: {formatCompact(r.fundNav)} · Share: {formatBps(r.sharePrice)}</p>
              </div>))}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
