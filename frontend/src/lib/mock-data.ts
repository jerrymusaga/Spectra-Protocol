export type Tier = 'unverified' | 'proven' | 'battle-tested' | 'elite';
export interface FundData {
  id: string; name: string; creator: string; creatorShort: string; tier: Tier;
  tvl: number; apy: number; performanceFee: number; forkCount: number;
  rebalanceCount: number; ageInDays: number; description: string;
  signalRules: SignalRuleData[]; allocations: AllocationData[];
  receipts: ReceiptData[]; navHistory: { date: string; nav: number }[]; isPublished: boolean;
}
export interface SignalRuleData {
  signalType: string; operator: 'gt' | 'lt'; thresholdBps: number;
  targetAllocations: number[]; isActive: boolean; label: string;
}
export interface AllocationData {
  venue: string; venueType: number; allocationBps: number;
  deployedAmount: number; apy: number; color: string;
}
export interface ReceiptData {
  id: string; timestamp: number; actionType: 'rebalance';
  signalType: string; signalValue: number; threshold: number;
  prevAllocations: number[]; newAllocations: number[];
  fundNav: number; sharePrice: number; venueDetails: string;
}

export const TIER_CONFIG: Record<Tier, { label: string; class: string; icon: string }> = {
  unverified: { label: 'Unverified', class: 'tier-unverified', icon: '○' },
  proven: { label: 'Proven', class: 'tier-proven', icon: '◉' },
  'battle-tested': { label: 'Battle-Tested', class: 'tier-battle-tested', icon: '◈' },
  elite: { label: 'Elite', class: 'tier-elite', icon: '✦' },
};

export const SIGNAL_LABELS: Record<string, string> = {
  sol_momentum: 'SOL 24h Momentum', usdc_lending_apy: 'USDC Lending APY',
  jlp_apy: 'JLP APY', sol_lending_apy: 'SOL Lending APY', lp_vault_apy: 'LP Vault APY',
};

export const VENUE_NAMES: Record<number, string> = {
  0: 'Idle (Vault)', 1: 'Kamino USDC Lending', 2: 'Kamino SOL Lending',
  3: 'Jupiter JLP', 4: 'Kamino JLP Multiply',
};

export const VENUE_COLORS: Record<number, string> = {
  0: '#5A5A70', 1: '#00E5A0', 2: '#00B880', 3: '#FFB547', 4: '#FF8C47',
};

function genNav(days: number, start: number, vol: number) {
  const h = []; let nav = start;
  for (let i = days; i >= 0; i--) {
    nav += (Math.random() - 0.35) * vol; nav = Math.max(nav, start * 0.9);
    h.push({ date: new Date(Date.now() - i * 86400000).toISOString().split('T')[0], nav: Math.round(nav * 100) / 100 });
  } return h;
}

function genReceipts(count: number): ReceiptData[] {
  const signals = ['sol_momentum', 'usdc_lending_apy', 'jlp_apy', 'sol_lending_apy'];
  const venues = ['Kamino USDC Lending', 'Kamino SOL Lending', 'Jupiter JLP', 'JLP Multiply'];
  return Array.from({ length: count }, (_, i) => {
    const sig = signals[Math.floor(Math.random() * signals.length)];
    const prev = [500, 3000 + Math.floor(Math.random()*2000), 1000 + Math.floor(Math.random()*1000),
      2000 + Math.floor(Math.random()*2000), Math.floor(Math.random()*1000)];
    prev[0] = 10000 - prev.slice(1).reduce((s,v)=>s+v,0); if(prev[0]<0) prev[0]=0;
    const next = [...prev]; next[1] += Math.floor(Math.random()*1000-500); next[3] += Math.floor(Math.random()*1000-500);
    const s = next.reduce((a,b)=>a+b,0); next[0] = 10000 - (next[1]+next[2]+next[3]+next[4]);
    return {
      id: `r-${i}`, timestamp: Date.now()/1000 - (count-i) * 86400 * Math.random() * 3,
      actionType: 'rebalance' as const, signalType: sig,
      signalValue: sig === 'sol_momentum' ? -(Math.floor(Math.random()*800)+200) : Math.floor(Math.random()*1200)+400,
      threshold: sig === 'sol_momentum' ? -500 : 800,
      prevAllocations: prev, newAllocations: next.map(v => Math.max(0, v)),
      fundNav: Math.floor(Math.random()*50000)+10000, sharePrice: Math.floor(Math.random()*2000)+9500,
      venueDetails: `${venues[Math.floor(Math.random()*venues.length)]} → ${venues[Math.floor(Math.random()*venues.length)]}`,
    };
  }).sort((a, b) => b.timestamp - a.timestamp);
}

export const MOCK_FUNDS: FundData[] = [
  {
    id: 'alpha-sentinel', name: 'Alpha Sentinel', creator: '7xKP...qN4r', creatorShort: '7xKP',
    tier: 'elite', tvl: 142500, apy: 14.8, performanceFee: 8, forkCount: 31, rebalanceCount: 89, ageInDays: 112,
    description: 'SOL momentum-driven yield rotation. Heavy JLP allocation during bull runs, shifts to USDC lending on drawdowns. Captures Kamino rate spikes aggressively.',
    signalRules: [
      { signalType: 'sol_momentum', operator: 'lt', thresholdBps: -500, targetAllocations: [500, 7500, 0, 1500, 500], isActive: true, label: 'If SOL drops >5% in 24h → 75% USDC Lending (safety mode)' },
      { signalType: 'usdc_lending_apy', operator: 'gt', thresholdBps: 1200, targetAllocations: [0, 8500, 0, 1000, 500], isActive: true, label: 'If USDC lending >12% APY → 85% USDC Lending (rate capture)' },
      { signalType: 'jlp_apy', operator: 'gt', thresholdBps: 1800, targetAllocations: [500, 2000, 500, 5500, 1500], isActive: true, label: 'If JLP APY >18% → 55% JLP (fee capture)' },
    ],
    allocations: [
      { venue: 'Kamino USDC Lending', venueType: 1, allocationBps: 3500, deployedAmount: 49875, apy: 8.4, color: '#00E5A0' },
      { venue: 'Kamino SOL Lending', venueType: 2, allocationBps: 1500, deployedAmount: 21375, apy: 5.2, color: '#00B880' },
      { venue: 'Jupiter JLP', venueType: 3, allocationBps: 3500, deployedAmount: 49875, apy: 16.8, color: '#FFB547' },
      { venue: 'JLP Multiply', venueType: 4, allocationBps: 1500, deployedAmount: 21375, apy: 28.4, color: '#FF8C47' },
    ],
    receipts: genReceipts(12), navHistory: genNav(90, 100000, 900), isPublished: true,
  },
  {
    id: 'steady-eddie', name: 'Steady Eddie', creator: '3mVR...x8Ht', creatorShort: '3mVR',
    tier: 'battle-tested', tvl: 89200, apy: 8.1, performanceFee: 5, forkCount: 14, rebalanceCount: 34, ageInDays: 45,
    description: 'Conservative stablecoin strategy. Mostly USDC lending with SOL lending buffer. Minimal JLP exposure. Designed for capital preservation with steady 7-10% returns.',
    signalRules: [
      { signalType: 'sol_momentum', operator: 'lt', thresholdBps: -300, targetAllocations: [0, 9000, 0, 500, 500], isActive: true, label: 'If SOL drops >3% → 90% USDC Lending' },
      { signalType: 'usdc_lending_apy', operator: 'gt', thresholdBps: 800, targetAllocations: [0, 7500, 1500, 500, 500], isActive: true, label: 'If USDC lending >8% → heavy lending split' },
      { signalType: 'sol_lending_apy', operator: 'gt', thresholdBps: 600, targetAllocations: [0, 5000, 4000, 500, 500], isActive: false, label: 'If SOL lending >6% → rebalance to SOL (inactive)' },
    ],
    allocations: [
      { venue: 'Kamino USDC Lending', venueType: 1, allocationBps: 7000, deployedAmount: 62440, apy: 7.8, color: '#00E5A0' },
      { venue: 'Kamino SOL Lending', venueType: 2, allocationBps: 2000, deployedAmount: 17840, apy: 5.1, color: '#00B880' },
      { venue: 'Jupiter JLP', venueType: 3, allocationBps: 1000, deployedAmount: 8920, apy: 14.2, color: '#FFB547' },
    ],
    receipts: genReceipts(8), navHistory: genNav(45, 75000, 350), isPublished: true,
  },
  {
    id: 'jlp-maximalist', name: 'JLP Maximalist', creator: '9pLK...wR2z', creatorShort: '9pLK',
    tier: 'proven', tvl: 52300, apy: 22.6, performanceFee: 10, forkCount: 9, rebalanceCount: 47, ageInDays: 21,
    description: 'Aggressive JLP-heavy strategy. 60%+ in Jupiter perpetuals LP for maximum fee capture. Leverages JLP via Kamino Multiply for amplified returns. Emergency USDC exit on major SOL drops.',
    signalRules: [
      { signalType: 'sol_momentum', operator: 'lt', thresholdBps: -800, targetAllocations: [0, 7000, 0, 2000, 1000], isActive: true, label: 'If SOL drops >8% → emergency exit to 70% USDC' },
      { signalType: 'jlp_apy', operator: 'gt', thresholdBps: 2000, targetAllocations: [0, 1000, 500, 5500, 3000], isActive: true, label: 'If JLP APY >20% → max JLP + 30% multiply' },
      { signalType: 'usdc_lending_apy', operator: 'gt', thresholdBps: 1500, targetAllocations: [0, 6000, 500, 2500, 1000], isActive: true, label: 'If USDC lending >15% → capture rate spike' },
    ],
    allocations: [
      { venue: 'Kamino USDC Lending', venueType: 1, allocationBps: 1500, deployedAmount: 7845, apy: 7.2, color: '#00E5A0' },
      { venue: 'Jupiter JLP', venueType: 3, allocationBps: 5000, deployedAmount: 26150, apy: 18.5, color: '#FFB547' },
      { venue: 'JLP Multiply', venueType: 4, allocationBps: 3500, deployedAmount: 18305, apy: 32.1, color: '#FF8C47' },
    ],
    receipts: genReceipts(15), navHistory: genNav(21, 35000, 1400), isPublished: true,
  },
  {
    id: 'sol-stacker', name: 'SOL Stacker', creator: '5tHG...mK9a', creatorShort: '5tHG',
    tier: 'proven', tvl: 28400, apy: 11.3, performanceFee: 6, forkCount: 5, rebalanceCount: 18, ageInDays: 14,
    description: 'SOL-centric strategy. Heavy SOL lending with JLP for diversified Solana exposure. Captures staking yield spread and perp fees simultaneously.',
    signalRules: [
      { signalType: 'sol_momentum', operator: 'lt', thresholdBps: -600, targetAllocations: [0, 6000, 1000, 2000, 1000], isActive: true, label: 'If SOL drops >6% → shift to 60% USDC safety' },
      { signalType: 'sol_lending_apy', operator: 'gt', thresholdBps: 700, targetAllocations: [0, 2000, 5000, 2000, 1000], isActive: true, label: 'If SOL lending >7% → 50% SOL lending' },
      { signalType: 'jlp_apy', operator: 'gt', thresholdBps: 1600, targetAllocations: [500, 1500, 2000, 4500, 1500], isActive: true, label: 'If JLP >16% → increase JLP allocation' },
    ],
    allocations: [
      { venue: 'Kamino USDC Lending', venueType: 1, allocationBps: 2500, deployedAmount: 7100, apy: 7.5, color: '#00E5A0' },
      { venue: 'Kamino SOL Lending', venueType: 2, allocationBps: 3500, deployedAmount: 9940, apy: 5.8, color: '#00B880' },
      { venue: 'Jupiter JLP', venueType: 3, allocationBps: 3000, deployedAmount: 8520, apy: 15.4, color: '#FFB547' },
      { venue: 'JLP Multiply', venueType: 4, allocationBps: 1000, deployedAmount: 2840, apy: 26.0, color: '#FF8C47' },
    ],
    receipts: genReceipts(6), navHistory: genNav(14, 22000, 600), isPublished: true,
  },
  {
    id: 'usdc-fortress', name: 'USDC Fortress', creator: '2bNQ...yT5p', creatorShort: '2bNQ',
    tier: 'unverified', tvl: 8200, apy: 6.8, performanceFee: 3, forkCount: 2, rebalanceCount: 5, ageInDays: 5,
    description: 'Ultra-conservative stablecoin-only strategy. 95%+ in USDC lending at all times. Only rebalances on extreme lending rate spikes. Near-zero risk profile.',
    signalRules: [
      { signalType: 'sol_momentum', operator: 'lt', thresholdBps: -1000, targetAllocations: [0, 10000, 0, 0, 0], isActive: true, label: 'If SOL drops >10% → 100% USDC Lending' },
      { signalType: 'usdc_lending_apy', operator: 'gt', thresholdBps: 1500, targetAllocations: [0, 9500, 500, 0, 0], isActive: true, label: 'If USDC lending >15% → almost all USDC lending' },
      { signalType: 'jlp_apy', operator: 'gt', thresholdBps: 2500, targetAllocations: [0, 8000, 0, 2000, 0], isActive: false, label: 'If JLP >25% → small JLP allocation (inactive)' },
    ],
    allocations: [
      { venue: 'Kamino USDC Lending', venueType: 1, allocationBps: 9500, deployedAmount: 7790, apy: 6.9, color: '#00E5A0' },
      { venue: 'Kamino SOL Lending', venueType: 2, allocationBps: 500, deployedAmount: 410, apy: 4.8, color: '#00B880' },
    ],
    receipts: genReceipts(3), navHistory: genNav(5, 8000, 40), isPublished: true,
  },
];

export const PROTOCOL_STATS = {
  totalTvl: MOCK_FUNDS.reduce((s, f) => s + f.tvl, 0),
  totalFunds: MOCK_FUNDS.length,
  totalReceipts: MOCK_FUNDS.reduce((s, f) => s + f.rebalanceCount, 0),
  totalForks: MOCK_FUNDS.reduce((s, f) => s + f.forkCount, 0),
  avgApy: Math.round(MOCK_FUNDS.reduce((s, f) => s + f.apy, 0) / MOCK_FUNDS.length * 10) / 10,
};

// ═══════════════════════════════════════════
// LEADERBOARD
// ═══════════════════════════════════════════
export interface LeaderboardEntry {
  fund: FundData; alphaBps: number; sharpeRatio: number; maxDrawdownBps: number;
  winRate: number; consistencyScore: number; compositeScore: number; rank: number;
}

const PASSIVE_BASELINE_APY = 6.5; // Kamino USDC lending baseline

function computeLeaderboard(funds: FundData[]): LeaderboardEntry[] {
  return funds.filter(f => f.isPublished && f.rebalanceCount >= 2).map(fund => {
    const alphaBps = Math.round((fund.apy - PASSIVE_BASELINE_APY) * 100);
    const returns = fund.navHistory.slice(1).map((d, i) => (d.nav - fund.navHistory[i].nav) / fund.navHistory[i].nav);
    const avgReturn = returns.reduce((s, r) => s + r, 0) / returns.length;
    const stdDev = Math.sqrt(returns.reduce((s, r) => s + Math.pow(r - avgReturn, 2), 0) / returns.length);
    const sharpeRatio = stdDev > 0 ? Math.round(avgReturn / stdDev * 100) / 100 : 0;
    let peak = fund.navHistory[0]?.nav || 0, maxDD = 0;
    for (const p of fund.navHistory) { if (p.nav > peak) peak = p.nav; const dd = (peak - p.nav) / peak; if (dd > maxDD) maxDD = dd; }
    const maxDrawdownBps = Math.round(maxDD * 10000);
    const wins = fund.receipts.filter((r, i) => i === fund.receipts.length - 1 || r.fundNav >= fund.receipts[i + 1].fundNav).length;
    const winRate = Math.round((wins / Math.max(fund.receipts.length, 1)) * 100);
    const consistencyScore = Math.min(100, Math.max(0, Math.round(100 - stdDev * 5000)));
    const compositeScore = Math.round(alphaBps * 0.30 + sharpeRatio * 200 * 0.25 + (100 - maxDrawdownBps / 50) * 0.15 + winRate * 0.15 + consistencyScore * 0.15);
    return { fund, alphaBps, sharpeRatio, maxDrawdownBps, winRate, consistencyScore, compositeScore, rank: 0 };
  }).sort((a, b) => b.compositeScore - a.compositeScore).map((e, i) => ({ ...e, rank: i + 1 }));
}

export const LEADERBOARD = computeLeaderboard(MOCK_FUNDS);
