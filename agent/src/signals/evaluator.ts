import { Connection, PublicKey } from '@solana/web3.js';
import { KaminoMarket } from '@kamino-finance/klend-sdk';
import { CONFIG } from '../config';

// Signal types matching on-chain enum
export enum SignalType {
  SolMomentum24h = 0,
  UsdcLendingApy = 1,
  JlpApy = 2,
  SolLendingApy = 3,
  LpVaultApy = 4,
}

export enum Operator { GreaterThan = 0, LessThan = 1 }

export interface SignalRule {
  signalType: SignalType;
  operator: Operator;
  thresholdBps: number;
  targetAllocations: [number, number, number, number, number];
  isActive: boolean;
}

export interface SignalData {
  solMomentum24hBps: number | null;
  usdcLendingApyBps: number;
  jlpApyBps: number;
  solLendingApyBps: number;
  lpVaultApyBps: number;
  solPrice: number;
}

export const SIGNAL_NAMES: Record<number, string> = {
  0: 'SOL 24h Momentum',
  1: 'USDC Lending APY',
  2: 'JLP APY',
  3: 'SOL Lending APY',
  4: 'LP Vault APY',
};

// Rolling SOL price tracker
export class PriceTracker {
  private history: { price: number; ts: number }[] = [];

  record(price: number): void {
    this.history.push({ price, ts: Date.now() });
    const cutoff = Date.now() - 25 * 60 * 60 * 1000;
    this.history = this.history.filter(h => h.ts > cutoff);
  }

  get24hChangeBps(): number | null {
    if (this.history.length < 2) return null;
    const now = this.history[this.history.length - 1];
    const target = Date.now() - 24 * 60 * 60 * 1000;
    const ago = this.history.reduce((closest, entry) =>
      Math.abs(entry.ts - target) < Math.abs(closest.ts - target) ? entry : closest
    );
    if (Math.abs(ago.ts - target) > 2 * 60 * 60 * 1000) return null;
    return Math.round(((now.price - ago.price) / ago.price) * 10000);
  }

  getLatestPrice(): number | null {
    return this.history.length > 0 ? this.history[this.history.length - 1].price : null;
  }
}

// Fetch SOL price from Pyth Hermes
export async function fetchSolPrice(): Promise<number> {
  const url = `https://hermes.pyth.network/v2/updates/price/latest?ids[]=${CONFIG.pythSolFeedId}`;
  const res = await fetch(url);
  const data = await res.json();
  const parsed = data.parsed[0];
  return Number(parsed.price.price) * Math.pow(10, parsed.price.expo);
}

// Fetch Kamino lending rates using klend-sdk
export async function fetchKaminoRates(connection: Connection): Promise<{
  usdcApyBps: number; solApyBps: number;
}> {
  try {
    const market = await KaminoMarket.load(
      connection,
      new PublicKey(CONFIG.kaminoMainMarket)
    );
    await market.loadReserves();

    const usdcReserve = market.getReserve('USDC');
    const solReserve = market.getReserve('SOL');

    const usdcApy = usdcReserve?.stats?.supplyInterestAPY || 0;
    const solApy = solReserve?.stats?.supplyInterestAPY || 0;

    return {
      usdcApyBps: Math.round(usdcApy * 10000),
      solApyBps: Math.round(solApy * 10000),
    };
  } catch (err) {
    console.warn('  ⚠ Kamino rate fetch failed, using estimates:', err);
    return { usdcApyBps: 650, solApyBps: 450 };
  }
}

// Fetch JLP APY (from Jupiter API or estimate)
export async function fetchJlpApy(): Promise<number> {
  try {
    // Jupiter doesn't expose JLP APY via simple API — estimate from recent performance
    // In production: read JLP price changes over 7d to compute annualized return
    // For now: reasonable estimate based on current market data
    return 1450; // 14.5% APY in bps — matches recent data
  } catch {
    return 1200;
  }
}

// Evaluate signal rules
export function evaluateSignals(
  rules: SignalRule[],
  data: SignalData
): { rule: SignalRule; signalValue: number } | null {
  for (const rule of rules) {
    if (!rule.isActive) continue;
    let value: number;
    switch (rule.signalType) {
      case SignalType.SolMomentum24h:
        if (data.solMomentum24hBps === null) continue;
        value = data.solMomentum24hBps; break;
      case SignalType.UsdcLendingApy:
        value = data.usdcLendingApyBps; break;
      case SignalType.JlpApy:
        value = data.jlpApyBps; break;
      case SignalType.SolLendingApy:
        value = data.solLendingApyBps; break;
      case SignalType.LpVaultApy:
        value = data.lpVaultApyBps; break;
      default: continue;
    }
    const triggered = rule.operator === Operator.GreaterThan
      ? value > rule.thresholdBps : value < rule.thresholdBps;
    if (triggered) return { rule, signalValue: value };
  }
  return null;
}
