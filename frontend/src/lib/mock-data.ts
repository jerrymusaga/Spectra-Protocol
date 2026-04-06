// ═══════════════════════════════════════════
// MOCK DATA — Replace with on-chain reads
// ═══════════════════════════════════════════

export type Tier = 'unverified' | 'proven' | 'battle-tested' | 'elite';

export interface FundData {
  id: string;
  name: string;
  creator: string;
  creatorShort: string;
  tier: Tier;
  tvl: number;
  apy: number;
  performanceFee: number;
  forkCount: number;
  rebalanceCount: number;
  ageInDays: number;
  description: string;
  signalRules: SignalRuleData[];
  allocations: AllocationData[];
  receipts: ReceiptData[];
  navHistory: { date: string; nav: number }[];
  isPublished: boolean;
}

export interface SignalRuleData {
  signalType: 'btc_momentum' | 'lending_rate' | 'pool_utilization';
  operator: 'gt' | 'lt';
  thresholdBps: number;
  targetAllocations: number[];
  isActive: boolean;
  label: string;
}

export interface AllocationData {
  venue: string;
  venueType: number;
  allocationBps: number;
  deployedAmount: number;
  apy: number;
  color: string;
}

export interface ReceiptData {
  id: string;
  timestamp: number;
  actionType: 'rebalance' | 'harvest' | 'emergency';
  signalType: string;
  signalValue: number;
  threshold: number;
  prevAllocations: number[];
  newAllocations: number[];
  fundNav: number;
  sharePrice: number;
}

export const TIER_CONFIG: Record<Tier, { label: string; class: string; icon: string }> = {
  unverified: { label: 'Unverified', class: 'tier-unverified', icon: '○' },
  proven: { label: 'Proven', class: 'tier-proven', icon: '◉' },
  'battle-tested': { label: 'Battle-Tested', class: 'tier-battle-tested', icon: '◈' },
  elite: { label: 'Elite', class: 'tier-elite', icon: '✦' },
};

export const SIGNAL_LABELS: Record<string, string> = {
  btc_momentum: 'BTC 24h Momentum',
  lending_rate: 'Lending Rate APY',
  pool_utilization: 'Pool Utilization',
};

export const VENUE_NAMES: Record<number, string> = {
  0: 'Idle (Vault)',
  1: 'Kamino Lending',
  2: 'Stable Yield Vault',
  3: 'High Vol Pool',
};

function generateNavHistory(days: number, startNav: number, volatility: number) {
  const history = [];
  let nav = startNav;
  for (let i = days; i >= 0; i--) {
    const date = new Date(Date.now() - i * 86400000);
    nav += (Math.random() - 0.35) * volatility;
    nav = Math.max(nav, startNav * 0.9);
    history.push({
      date: date.toISOString().split('T')[0],
      nav: Math.round(nav * 100) / 100,
    });
  }
  return history;
}

function generateReceipts(count: number): ReceiptData[] {
  const receipts: ReceiptData[] = [];
  const signals = ['btc_momentum', 'lending_rate', 'pool_utilization'];
  for (let i = 0; i < count; i++) {
    const signal = signals[Math.floor(Math.random() * signals.length)];
    const prev = [
      Math.floor(Math.random() * 5000) + 2000,
      Math.floor(Math.random() * 4000) + 2000,
      0,
    ];
    prev[2] = 10000 - prev[0] - prev[1];
    const next = [
      Math.floor(Math.random() * 5000) + 2000,
      Math.floor(Math.random() * 4000) + 2000,
      0,
    ];
    next[2] = 10000 - next[0] - next[1];

    receipts.push({
      id: `receipt-${i}`,
      timestamp: Date.now() / 1000 - (count - i) * 86400 * Math.random() * 3,
      actionType: 'rebalance',
      signalType: signal,
      signalValue: signal === 'btc_momentum'
        ? -(Math.floor(Math.random() * 800) + 200)
        : Math.floor(Math.random() * 1200) + 400,
      threshold: signal === 'btc_momentum' ? -500 : 800,
      prevAllocations: prev,
      newAllocations: next,
      fundNav: Math.floor(Math.random() * 50000) + 10000,
      sharePrice: Math.floor(Math.random() * 2000) + 9500,
    });
  }
  return receipts.sort((a, b) => b.timestamp - a.timestamp);
}

export const MOCK_FUNDS: FundData[] = [
  {
    id: 'fund-alpha-sentinel',
    name: 'Alpha Sentinel',
    creator: '7xKP...qN4r',
    creatorShort: '7xKP',
    tier: 'elite',
    tvl: 142500,
    apy: 12.4,
    performanceFee: 8,
    forkCount: 31,
    rebalanceCount: 89,
    ageInDays: 112,
    description: 'Momentum-driven yield rotation. Shifts to safety on BTC drawdowns, chases lending rate spikes aggressively.',
    signalRules: [
      { signalType: 'btc_momentum', operator: 'lt', thresholdBps: -500, targetAllocations: [8000, 1500, 500], isActive: true, label: 'If BTC drops >5% in 24h → 80% Kamino Lending' },
      { signalType: 'lending_rate', operator: 'gt', thresholdBps: 800, targetAllocations: [9000, 500, 500], isActive: true, label: 'If lending rate >8% APY → 90% Kamino Lending' },
      { signalType: 'pool_utilization', operator: 'gt', thresholdBps: 8000, targetAllocations: [3000, 4000, 3000], isActive: true, label: 'If pool >80% utilized → balanced split' },
    ],
    allocations: [
      { venue: 'Kamino Lending', venueType: 1, allocationBps: 6000, deployedAmount: 85500, apy: 9.2, color: '#00E5A0' },
      { venue: 'Stable Yield Vault', venueType: 2, allocationBps: 2500, deployedAmount: 35625, apy: 6.1, color: '#6082FF' },
      { venue: 'High Vol Pool', venueType: 3, allocationBps: 1500, deployedAmount: 21375, apy: 18.7, color: '#FFB547' },
    ],
    receipts: generateReceipts(12),
    navHistory: generateNavHistory(90, 100000, 800),
    isPublished: true,
  },
  {
    id: 'fund-steady-eddie',
    name: 'Steady Eddie',
    creator: '3mVR...x8Ht',
    creatorShort: '3mVR',
    tier: 'battle-tested',
    tvl: 89200,
    apy: 7.8,
    performanceFee: 5,
    forkCount: 14,
    rebalanceCount: 34,
    ageInDays: 45,
    description: 'Conservative strategy. Prioritizes lending stability, minimal exposure to volatile pools.',
    signalRules: [
      { signalType: 'btc_momentum', operator: 'lt', thresholdBps: -300, targetAllocations: [9500, 500, 0], isActive: true, label: 'If BTC drops >3% → 95% Kamino Lending' },
      { signalType: 'lending_rate', operator: 'gt', thresholdBps: 600, targetAllocations: [8000, 2000, 0], isActive: true, label: 'If lending rate >6% → heavy lending' },
      { signalType: 'pool_utilization', operator: 'lt', thresholdBps: 5000, targetAllocations: [5000, 3000, 2000], isActive: false, label: 'If pool <50% utilized → diversify' },
    ],
    allocations: [
      { venue: 'Kamino Lending', venueType: 1, allocationBps: 7500, deployedAmount: 66900, apy: 7.1, color: '#00E5A0' },
      { venue: 'Stable Yield Vault', venueType: 2, allocationBps: 2500, deployedAmount: 22300, apy: 5.4, color: '#6082FF' },
      { venue: 'High Vol Pool', venueType: 3, allocationBps: 0, deployedAmount: 0, apy: 0, color: '#FFB547' },
    ],
    receipts: generateReceipts(8),
    navHistory: generateNavHistory(45, 75000, 400),
    isPublished: true,
  },
  {
    id: 'fund-degen-pulse',
    name: 'Degen Pulse',
    creator: '9pLK...wR2z',
    creatorShort: '9pLK',
    tier: 'proven',
    tvl: 34800,
    apy: 21.3,
    performanceFee: 10,
    forkCount: 7,
    rebalanceCount: 56,
    ageInDays: 18,
    description: 'Aggressive yield hunting. High pool exposure, frequent rebalances chasing APY spikes.',
    signalRules: [
      { signalType: 'btc_momentum', operator: 'lt', thresholdBps: -800, targetAllocations: [7000, 2000, 1000], isActive: true, label: 'If BTC drops >8% → safety mode' },
      { signalType: 'lending_rate', operator: 'gt', thresholdBps: 1200, targetAllocations: [8500, 1000, 500], isActive: true, label: 'If lending >12% → max lending' },
      { signalType: 'pool_utilization', operator: 'lt', thresholdBps: 6000, targetAllocations: [2000, 3000, 5000], isActive: true, label: 'If pool <60% → heavy pool allocation' },
    ],
    allocations: [
      { venue: 'Kamino Lending', venueType: 1, allocationBps: 2000, deployedAmount: 6960, apy: 8.8, color: '#00E5A0' },
      { venue: 'Stable Yield Vault', venueType: 2, allocationBps: 3000, deployedAmount: 10440, apy: 6.9, color: '#6082FF' },
      { venue: 'High Vol Pool', venueType: 3, allocationBps: 5000, deployedAmount: 17400, apy: 32.1, color: '#FFB547' },
    ],
    receipts: generateReceipts(15),
    navHistory: generateNavHistory(18, 25000, 1200),
    isPublished: true,
  },
  {
    id: 'fund-zen-garden',
    name: 'Zen Garden',
    creator: '5tHG...mK9a',
    creatorShort: '5tHG',
    tier: 'unverified',
    tvl: 5200,
    apy: 5.1,
    performanceFee: 3,
    forkCount: 1,
    rebalanceCount: 4,
    ageInDays: 3,
    description: 'Ultra-conservative. Mostly idle vault with minimal signal sensitivity.',
    signalRules: [
      { signalType: 'btc_momentum', operator: 'lt', thresholdBps: -1000, targetAllocations: [10000, 0, 0], isActive: true, label: 'If BTC drops >10% → full lending safety' },
      { signalType: 'lending_rate', operator: 'gt', thresholdBps: 500, targetAllocations: [7000, 3000, 0], isActive: true, label: 'If lending >5% → shift to lending' },
      { signalType: 'pool_utilization', operator: 'gt', thresholdBps: 9000, targetAllocations: [5000, 5000, 0], isActive: false, label: 'Pool utilization rule (inactive)' },
    ],
    allocations: [
      { venue: 'Kamino Lending', venueType: 1, allocationBps: 6000, deployedAmount: 3120, apy: 5.2, color: '#00E5A0' },
      { venue: 'Stable Yield Vault', venueType: 2, allocationBps: 4000, deployedAmount: 2080, apy: 4.8, color: '#6082FF' },
      { venue: 'High Vol Pool', venueType: 3, allocationBps: 0, deployedAmount: 0, apy: 0, color: '#FFB547' },
    ],
    receipts: generateReceipts(4),
    navHistory: generateNavHistory(3, 5000, 50),
    isPublished: true,
  },
];

export const PROTOCOL_STATS = {
  totalTvl: MOCK_FUNDS.reduce((sum, f) => sum + f.tvl, 0),
  totalFunds: MOCK_FUNDS.length,
  totalReceipts: MOCK_FUNDS.reduce((sum, f) => sum + f.rebalanceCount, 0),
  totalForks: MOCK_FUNDS.reduce((sum, f) => sum + f.forkCount, 0),
  avgApy: Math.round(MOCK_FUNDS.reduce((sum, f) => sum + f.apy, 0) / MOCK_FUNDS.length * 10) / 10,
};

// ═══════════════════════════════════════════
// LEADERBOARD — Computed from receipt data
// ═══════════════════════════════════════════

export interface LeaderboardEntry {
  fund: FundData;
  alphaBps: number;          // alpha vs passive baseline (bps)
  sharpeRatio: number;       // risk-adjusted return (simplified)
  maxDrawdownBps: number;    // worst peak-to-trough (bps)
  winRate: number;           // % of rebalances that improved NAV
  avgRebalanceImpactBps: number; // avg NAV change per rebalance
  consistencyScore: number;  // 0-100, how consistent returns are
  compositeScore: number;    // weighted rank score
  rank: number;
}

const PASSIVE_BASELINE_APY = 5.2; // Kamino USDC lending baseline

function computeLeaderboard(funds: FundData[]): LeaderboardEntry[] {
  const entries: LeaderboardEntry[] = funds
    .filter(f => f.isPublished && f.rebalanceCount >= 2)
    .map(fund => {
      // Alpha = fund APY - passive baseline
      const alphaBps = Math.round((fund.apy - PASSIVE_BASELINE_APY) * 100);

      // Simulated Sharpe from NAV history
      const returns = fund.navHistory.slice(1).map((d, i) =>
        (d.nav - fund.navHistory[i].nav) / fund.navHistory[i].nav
      );
      const avgReturn = returns.reduce((s, r) => s + r, 0) / returns.length;
      const stdDev = Math.sqrt(
        returns.reduce((s, r) => s + Math.pow(r - avgReturn, 2), 0) / returns.length
      );
      const sharpeRatio = stdDev > 0
        ? Math.round(avgReturn / stdDev * 100) / 100
        : 0;

      // Max drawdown from NAV history
      let peak = fund.navHistory[0]?.nav || 0;
      let maxDrawdown = 0;
      for (const point of fund.navHistory) {
        if (point.nav > peak) peak = point.nav;
        const dd = (peak - point.nav) / peak;
        if (dd > maxDrawdown) maxDrawdown = dd;
      }
      const maxDrawdownBps = Math.round(maxDrawdown * 10000);

      // Win rate from receipts (% where NAV increased)
      const wins = fund.receipts.filter((r, i) => {
        if (i === fund.receipts.length - 1) return true;
        return r.fundNav >= fund.receipts[i + 1].fundNav;
      }).length;
      const winRate = Math.round((wins / Math.max(fund.receipts.length, 1)) * 100);

      // Avg rebalance impact
      const impacts = fund.receipts.slice(0, -1).map((r, i) => {
        const next = fund.receipts[i + 1];
        return next ? ((r.fundNav - next.fundNav) / next.fundNav) * 10000 : 0;
      });
      const avgRebalanceImpactBps = Math.round(
        impacts.reduce((s, i) => s + i, 0) / Math.max(impacts.length, 1)
      );

      // Consistency: inverse of return volatility, normalized 0-100
      const consistencyScore = Math.min(100, Math.max(0,
        Math.round(100 - stdDev * 5000)
      ));

      // Composite score: weighted blend
      const compositeScore = Math.round(
        alphaBps * 0.30 +
        sharpeRatio * 200 * 0.25 +
        (100 - maxDrawdownBps / 50) * 0.15 +
        winRate * 0.15 +
        consistencyScore * 0.15
      );

      return {
        fund,
        alphaBps,
        sharpeRatio,
        maxDrawdownBps,
        winRate,
        avgRebalanceImpactBps,
        consistencyScore,
        compositeScore,
        rank: 0,
      };
    })
    .sort((a, b) => b.compositeScore - a.compositeScore);

  // Assign ranks
  entries.forEach((e, i) => { e.rank = i + 1; });

  return entries;
}

export const LEADERBOARD = computeLeaderboard(MOCK_FUNDS);
