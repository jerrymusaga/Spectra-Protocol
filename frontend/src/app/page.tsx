'use client';
import Link from 'next/link';
import { MOCK_FUNDS, PROTOCOL_STATS, LEADERBOARD, TIER_CONFIG } from '@/lib/mock-data';
import { formatCompact } from '@/lib/utils';
import { StrategyCard } from '@/components/marketplace/StrategyCard';

export default function HomePage() {
  return (<div className="relative">
    <div className="gradient-orb w-[600px] h-[600px] bg-spectra-accent top-[-200px] left-[-200px]" />
    <div className="gradient-orb w-[400px] h-[400px] bg-spectra-amber top-[100px] right-[-100px]" style={{ animationDelay: '10s' }} />

    {/* Hero */}
    <section className="relative pt-24 pb-32 px-6"><div className="max-w-7xl mx-auto"><div className="max-w-3xl">
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-spectra-surface border border-spectra-border mb-8 animate-fade-in">
        <div className="w-1.5 h-1.5 rounded-full bg-spectra-accent animate-pulse" />
        <span className="text-xs font-medium text-spectra-text-dim tracking-wide">REAL KAMINO + JUPITER INTEGRATIONS — VERIFIED ON SOLANA</span>
      </div>
      <h1 className="font-display text-6xl md:text-7xl lg:text-8xl leading-[0.95] tracking-tight mb-6 animate-slide-up">
        <span className="text-spectra-text">Strategy vaults</span><br /><span className="italic text-gradient">you can verify.</span>
      </h1>
      <p className="text-lg md:text-xl text-spectra-text-dim leading-relaxed max-w-xl mb-10 animate-slide-up" style={{ animationDelay: '0.2s', opacity: 0 }}>
        Deploy across Kamino Lending, Jupiter JLP, and leveraged multiply positions. Every rebalance logged as an immutable receipt. Fork strategies with proven track records. Trust that&apos;s on-chain, not self-reported.
      </p>
      <div className="flex items-center gap-4 animate-slide-up" style={{ animationDelay: '0.3s', opacity: 0 }}>
        <Link href="/marketplace" className="btn-primary">Browse Strategies</Link>
        <Link href="/fund/create" className="btn-secondary">Create a Vault</Link>
      </div>
    </div></div></section>

    {/* Stats */}
    <section className="relative border-y border-spectra-border bg-spectra-surface/50 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-6 py-6 grid grid-cols-2 md:grid-cols-5 gap-6">
        {[{ l: 'Total Value Locked', v: formatCompact(PROTOCOL_STATS.totalTvl) }, { l: 'Active Strategies', v: String(PROTOCOL_STATS.totalFunds) },
          { l: 'On-Chain Receipts', v: String(PROTOCOL_STATS.totalReceipts) }, { l: 'Strategy Forks', v: String(PROTOCOL_STATS.totalForks) },
          { l: 'Avg. APY', v: `${PROTOCOL_STATS.avgApy}%` }].map(({ l, v }, i) => (
          <div key={l} className="text-center animate-fade-in" style={{ animationDelay: `${i * 0.1}s`, opacity: 0 }}>
            <p className="text-2xl md:text-3xl font-display italic">{v}</p><p className="text-xs text-spectra-text-muted mt-1 tracking-wide uppercase">{l}</p>
          </div>))}
      </div>
    </section>

    {/* How it works */}
    <section className="relative py-24 px-6"><div className="max-w-7xl mx-auto">
      <h2 className="font-display text-4xl md:text-5xl italic mb-4 text-center">How it works</h2>
      <p className="text-spectra-text-dim text-center mb-16 max-w-lg mx-auto">Real venues. Real yields. Verifiable receipts.</p>
      <div className="grid md:grid-cols-3 gap-6">
        {[{ s: '01', t: 'Create & Configure', d: 'Define signal rules: SOL momentum, Kamino lending rates, JLP APY thresholds. Choose your venues — Kamino Lending, Jupiter JLP, Multiply positions.', c: '#00E5A0' },
          { s: '02', t: 'Execute & Prove', d: 'Your agent monitors Pyth SOL/USD feeds and Kamino rates. When signals fire, it rebalances across real venues via their SDKs. Every action logged as an immutable receipt.', c: '#6082FF' },
          { s: '03', t: 'Publish & Earn', d: 'Publish to the marketplace. Others fork your proven strategy and deposit USDC. You earn fork fees + performance fees on their yield. Passive income from verified alpha.', c: '#FFB547' }
        ].map(({ s, t, d, c }, i) => (
          <div key={s} className="glass-card p-8 relative animate-slide-up" style={{ animationDelay: `${i * 0.15}s`, opacity: 0 }}>
            <div className="absolute top-0 left-0 w-full h-[2px] rounded-t-2xl opacity-60" style={{ background: `linear-gradient(90deg, ${c}, transparent)` }} />
            <span className="font-mono text-xs font-medium tracking-widest mb-4 block" style={{ color: c }}>{s}</span>
            <h3 className="font-display text-2xl italic mb-3">{t}</h3>
            <p className="text-sm text-spectra-text-dim leading-relaxed">{d}</p>
          </div>))}
      </div>
    </div></section>

    {/* Venue showcase */}
    <section className="relative py-16 px-6 border-t border-spectra-border"><div className="max-w-7xl mx-auto">
      <h2 className="font-display text-3xl italic mb-8 text-center">Real Yield Venues</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[{ n: 'Kamino USDC Lending', apy: '6-20%+', risk: 'Low', c: '#00E5A0', desc: 'Supply USDC to K-Lend. Earn lending interest with zero IL risk.' },
          { n: 'Kamino SOL Lending', apy: '3-8%', risk: 'Low-Med', c: '#00B880', desc: 'Supply SOL to K-Lend. Earn yield on SOL with price exposure.' },
          { n: 'Jupiter JLP', apy: '10-20%', risk: 'Medium', c: '#FFB547', desc: 'Diversified perps LP basket. Real yield from Jupiter trading fees.' },
          { n: 'JLP Multiply', apy: '20-35%', risk: 'Med-High', c: '#FF8C47', desc: 'Leveraged JLP via Kamino. Amplified returns, liquidation risk.' },
        ].map(({ n, apy, risk, c, desc }) => (
          <div key={n} className="glass-card p-5">
            <div className="w-3 h-3 rounded-full mb-3" style={{ backgroundColor: c }} />
            <h4 className="font-medium text-sm mb-1">{n}</h4>
            <p className="text-xs text-spectra-text-muted mb-3">{desc}</p>
            <div className="flex items-center justify-between">
              <span className="text-sm font-display italic" style={{ color: c }}>{apy}</span>
              <span className="text-[10px] text-spectra-text-muted">{risk} risk</span>
            </div>
          </div>))}
      </div>
    </div></section>

    {/* Featured + Leaderboard */}
    <section className="relative py-24 px-6 border-t border-spectra-border"><div className="max-w-7xl mx-auto">
      <div className="flex items-end justify-between mb-12">
        <div><h2 className="font-display text-4xl md:text-5xl italic mb-2">Top Strategies</h2>
          <p className="text-spectra-text-dim">Ranked by verified on-chain performance.</p></div>
        <Link href="/marketplace" className="btn-secondary text-xs hidden md:block">View All →</Link>
      </div>
      <div className="grid md:grid-cols-2 gap-6">{MOCK_FUNDS.slice(0, 4).map((f, i) => <StrategyCard key={f.id} fund={f} index={i} />)}</div>
    </div></section>

    {/* CTA */}
    <section className="relative py-24 px-6"><div className="max-w-3xl mx-auto text-center">
      <h2 className="font-display text-5xl md:text-6xl italic mb-6">Trust is <span className="text-gradient">proven,</span><br />not promised.</h2>
      <p className="text-spectra-text-dim text-lg mb-10 max-w-xl mx-auto">Every decision timestamped. Every track record on-chain. No self-reported returns. No deleted strategies. Just proof.</p>
      <Link href="/marketplace" className="btn-primary text-base px-8 py-4">Explore the Marketplace</Link>
    </div></section>
  </div>);
}
