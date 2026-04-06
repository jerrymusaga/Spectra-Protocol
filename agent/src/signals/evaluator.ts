/**
 * Signal Evaluator
 *
 * Monitors market signals and determines when to trigger rebalances.
 * Uses Pyth for BTC price data and direct protocol reads for lending rates.
 */

export enum SignalType {
  BtcMomentum24h = 0,
  LendingRateApy = 1,
  PoolUtilization = 2,
}

export enum Operator {
  GreaterThan = 0,
  LessThan = 1,
}

export interface SignalRule {
  signalType: SignalType;
  operator: Operator;
  thresholdBps: number;
  targetAllocations: [number, number, number];
  isActive: boolean;
}

export interface SignalData {
  btcMomentum24hBps: number;
  lendingRateApyBps: number;
  poolUtilizationBps: number;
}

// Rolling BTC price tracker for 24h momentum calculation
export class PriceTracker {
  private history: { price: number; ts: number }[] = [];

  record(price: number): void {
    this.history.push({ price, ts: Date.now() });
    // Keep 25 hours of data
    const cutoff = Date.now() - 25 * 60 * 60 * 1000;
    this.history = this.history.filter(h => h.ts > cutoff);
  }

  get24hChangeBps(): number | null {
    if (this.history.length < 2) return null;
    const now = this.history[this.history.length - 1];
    // Find the entry closest to 24h ago
    const target = Date.now() - 24 * 60 * 60 * 1000;
    const ago = this.history.reduce((closest, entry) => {
      return Math.abs(entry.ts - target) < Math.abs(closest.ts - target) ? entry : closest;
    });
    if (Math.abs(ago.ts - target) > 2 * 60 * 60 * 1000) return null; // >2h gap
    return Math.round(((now.price - ago.price) / ago.price) * 10000);
  }
}

/**
 * Evaluate signal rules against current market data.
 * Returns the first triggered rule, or null if none triggered.
 */
export function evaluateSignals(
  rules: SignalRule[],
  data: SignalData
): { rule: SignalRule; signalValue: number } | null {
  for (const rule of rules) {
    if (!rule.isActive) continue;

    let value: number;
    switch (rule.signalType) {
      case SignalType.BtcMomentum24h:
        value = data.btcMomentum24hBps;
        break;
      case SignalType.LendingRateApy:
        value = data.lendingRateApyBps;
        break;
      case SignalType.PoolUtilization:
        value = data.poolUtilizationBps;
        break;
      default:
        continue;
    }

    const triggered = rule.operator === Operator.GreaterThan
      ? value > rule.thresholdBps
      : value < rule.thresholdBps;

    if (triggered) {
      return { rule, signalValue: value };
    }
  }

  return null;
}

/**
 * Fetch BTC price from Pyth Hermes API.
 * For hackathon: uses REST endpoint, production would use WebSocket.
 */
export async function fetchBtcPrice(): Promise<{ price: number; confidence: number }> {
  const PYTH_BTC_FEED = '0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43';
  const url = `https://hermes.pyth.network/v2/updates/price/latest?ids[]=${PYTH_BTC_FEED}`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    const parsed = data.parsed[0];
    const price = Number(parsed.price.price) * Math.pow(10, parsed.price.expo);
    const conf = Number(parsed.price.conf) * Math.pow(10, parsed.price.expo);
    return { price, confidence: conf };
  } catch (err) {
    console.error('Failed to fetch BTC price from Pyth:', err);
    throw err;
  }
}

/**
 * Fetch Kamino lending rate for USDC.
 * For hackathon: returns a simulated rate.
 * Production: read from Kamino reserve account.
 */
export async function fetchLendingRate(): Promise<number> {
  // TODO: Read actual Kamino reserve account for USDC supply APY
  // For now, simulate a rate between 4-12% APY
  return Math.floor(400 + Math.random() * 800); // bps
}

/**
 * Fetch pool utilization.
 * For hackathon: returns a simulated value.
 */
export async function fetchPoolUtilization(): Promise<number> {
  // TODO: Read actual pool depth from venue
  return Math.floor(3000 + Math.random() * 5000); // bps
}
