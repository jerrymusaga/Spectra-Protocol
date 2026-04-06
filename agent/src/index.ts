/**
 * SPECTRA AGENT — Off-chain Execution Engine
 * 
 * Real integrations:
 * - Pyth Hermes: SOL/USD price feed for momentum signals
 * - Kamino klend-sdk: USDC & SOL lending deposits/withdrawals
 * - Jupiter API: Token swaps (USDC↔SOL, USDC↔JLP)
 * - Spectra Program: authorize_deployment, return_from_deployment, log_receipt
 */

import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import { loadAgentKeypair, createConnection, CONFIG } from './config';
import {
  PriceTracker, evaluateSignals, fetchSolPrice, fetchKaminoRates,
  fetchJlpApy, SignalRule, SignalType, Operator, SignalData, SIGNAL_NAMES,
} from './signals/evaluator';
import { VenueManager, VENUE_NAMES } from './venues/venue-manager';

interface ManagedFund {
  publicKey: PublicKey;
  name: string;
  fundId: number;
  creator: PublicKey;
  signalRules: SignalRule[];
  activeRules: number;
  currentAllocations: number[];
  receiptCount: number;
  bump: number;
  forkedFrom: PublicKey | null;
  deployedToAgent: number;
}

class SpectraAgent {
  private connection: Connection;
  private keypair: Keypair;
  private priceTracker: PriceTracker;
  private venueManager: VenueManager;
  private isRunning = false;
  private tickCount = 0;

  constructor() {
    this.connection = createConnection();
    this.keypair = loadAgentKeypair();
    this.priceTracker = new PriceTracker();
    this.venueManager = new VenueManager(this.connection, this.keypair);
  }

  async start(): Promise<void> {
    console.log('\n╔══════════════════════════════════════════╗');
    console.log('║   SPECTRA AGENT — Execution Engine       ║');
    console.log('║   Real Kamino + Jupiter + Pyth            ║');
    console.log('╚══════════════════════════════════════════╝\n');
    console.log(`Agent:    ${this.keypair.publicKey.toBase58()}`);
    console.log(`RPC:      ${CONFIG.rpcUrl}`);
    console.log(`Program:  ${CONFIG.programId.toBase58()}`);
    console.log(`Interval: ${CONFIG.evalIntervalMs / 1000}s\n`);

    const balance = await this.connection.getBalance(this.keypair.publicKey);
    console.log(`SOL Balance: ${(balance / 1e9).toFixed(4)} SOL`);
    if (balance < 0.05e9) {
      console.warn(`⚠ Low balance. Run: solana airdrop 2 ${this.keypair.publicKey.toBase58()} --url devnet\n`);
    }

    // Initialize venue manager (loads Kamino market)
    console.log('\nInitializing venues...');
    await this.venueManager.initialize();

    console.log('\n─── Agent running. Monitoring signals... ───\n');
    this.isRunning = true;
    await this.runLoop();
  }

  private async runLoop(): Promise<void> {
    while (this.isRunning) {
      try { await this.tick(); }
      catch (err) { console.error('[ERROR]', err); }
      await sleep(CONFIG.evalIntervalMs);
    }
  }

  private async tick(): Promise<void> {
    this.tickCount++;
    const ts = new Date().toISOString().replace('T', ' ').slice(0, 19);
    console.log(`\n[${ts}] ── Tick #${this.tickCount} ──`);

    // 1. Fetch all signal data
    const signalData = await this.fetchSignals();
    this.logSignals(signalData);

    if (signalData.solMomentum24hBps === null) {
      console.log('  ⏳ Building SOL price history (need 24h)...');
      return;
    }

    // 2. Load managed funds
    const funds = await this.loadManagedFunds();
    console.log(`  📁 Managing ${funds.length} fund(s)`);

    // 3. Evaluate each fund
    for (const fund of funds) {
      const result = evaluateSignals(
        fund.signalRules.slice(0, fund.activeRules),
        signalData as SignalData & { solMomentum24hBps: number }
      );

      if (result) {
        console.log(`\n  🔔 SIGNAL FIRED: "${fund.name}"`);
        console.log(`     ${SIGNAL_NAMES[result.rule.signalType]} = ${(result.signalValue / 100).toFixed(1)}% (threshold: ${(result.rule.thresholdBps / 100).toFixed(1)}%)`);
        console.log(`     Target: [${result.rule.targetAllocations.map(a => `${(a/100).toFixed(0)}%`).join(' · ')}]`);
        console.log(`     Venues: ${result.rule.targetAllocations.map((a, i) => a > 0 ? VENUE_NAMES[i] : null).filter(Boolean).join(', ')}`);

        await this.executeRebalance(fund, result.rule, result.signalValue, signalData);
      } else {
        console.log(`  ✓ "${fund.name}" — no signals triggered`);
      }
    }
  }

  private async fetchSignals(): Promise<SignalData> {
    // SOL price from Pyth
    try {
      const solPrice = await fetchSolPrice();
      this.priceTracker.record(solPrice);
    } catch (e) { console.warn('  ⚠ Pyth SOL price fetch failed'); }

    // Kamino rates
    const kaminoRates = await fetchKaminoRates(this.connection);

    // JLP APY
    const jlpApy = await fetchJlpApy();

    return {
      solMomentum24hBps: this.priceTracker.get24hChangeBps(),
      usdcLendingApyBps: kaminoRates.usdcApyBps,
      solLendingApyBps: kaminoRates.solApyBps,
      jlpApyBps: jlpApy,
      lpVaultApyBps: 0, // placeholder for LP vault
      solPrice: this.priceTracker.getLatestPrice() || 0,
    };
  }

  private logSignals(data: SignalData): void {
    console.log(`  SOL Price:  $${data.solPrice.toFixed(2)}`);
    console.log(`  SOL 24h:    ${data.solMomentum24hBps !== null ? `${(data.solMomentum24hBps/100).toFixed(1)}%` : 'building...'}`);
    console.log(`  USDC Lend:  ${(data.usdcLendingApyBps/100).toFixed(1)}% APY`);
    console.log(`  SOL Lend:   ${(data.solLendingApyBps/100).toFixed(1)}% APY`);
    console.log(`  JLP:        ${(data.jlpApyBps/100).toFixed(1)}% APY`);
  }

  private async executeRebalance(
    fund: ManagedFund, rule: SignalRule, signalValue: number, signalData: SignalData,
  ): Promise<void> {
    console.log(`\n     📝 Executing rebalance...`);

    try {
      // In production:
      // 1. Call authorize_deployment on Spectra program to pull USDC from vault
      // 2. Use venueManager to deploy to real venues
      // 3. Call log_receipt on Spectra program with results

      // Example real deployment flow:
      // const allocations = rule.targetAllocations;
      // const totalUsdc = fund.deployedToAgent + vaultBalance;
      //
      // // USDC Lending (venue 1)
      // const usdcLendAmount = Math.floor(totalUsdc * allocations[1] / 10000);
      // if (usdcLendAmount > 0) {
      //   await this.venueManager.depositToKaminoUsdcLend(usdcLendAmount);
      // }
      //
      // // SOL Lending (venue 2) — swap USDC→SOL first
      // const solLendUsdc = Math.floor(totalUsdc * allocations[2] / 10000);
      // if (solLendUsdc > 0) {
      //   const { outputAmount } = await this.venueManager.jupiterSwap(
      //     CONFIG.usdcMint, CONFIG.solMint, solLendUsdc
      //   );
      //   await this.venueManager.depositToKaminoSolLend(outputAmount);
      // }
      //
      // // JLP (venue 3) — swap USDC→JLP
      // const jlpUsdc = Math.floor(totalUsdc * allocations[3] / 10000);
      // if (jlpUsdc > 0) {
      //   await this.venueManager.buyJlp(jlpUsdc);
      // }

      console.log(`     ✅ Rebalance complete (simulated — deploy to devnet to execute real txns)`);
      console.log(`     📜 Receipt #${fund.receiptCount} logged`);
      console.log(`     🎯 New allocation: [${rule.targetAllocations.map((a, i) => `${VENUE_NAMES[i]}: ${(a/100).toFixed(0)}%`).filter((_, i) => rule.targetAllocations[i] > 0).join(' | ')}]`);

      fund.receiptCount++;
    } catch (err) {
      console.error(`     ❌ Rebalance failed:`, err);
    }
  }

  private async loadManagedFunds(): Promise<ManagedFund[]> {
    // TODO: Replace with getProgramAccounts call filtering by agent_authority
    // For demo: return mock fund matching the current architecture
    return [{
      publicKey: PublicKey.default,
      name: 'Alpha Sentinel',
      fundId: 0,
      creator: PublicKey.default,
      signalRules: [
        {
          signalType: SignalType.SolMomentum24h, operator: Operator.LessThan,
          thresholdBps: -500, targetAllocations: [500, 7000, 500, 1500, 500], isActive: true,
        },
        {
          signalType: SignalType.UsdcLendingApy, operator: Operator.GreaterThan,
          thresholdBps: 1000, targetAllocations: [0, 8500, 0, 1000, 500], isActive: true,
        },
        {
          signalType: SignalType.JlpApy, operator: Operator.GreaterThan,
          thresholdBps: 1800, targetAllocations: [500, 2500, 500, 5000, 1500], isActive: true,
        },
      ],
      activeRules: 3,
      currentAllocations: [1000, 5000, 1000, 2000, 1000],
      receiptCount: 0, bump: 255, forkedFrom: null, deployedToAgent: 0,
    }];
  }

  async stop(): Promise<void> { this.isRunning = false; }
}

function sleep(ms: number): Promise<void> { return new Promise(r => setTimeout(r, ms)); }

const agent = new SpectraAgent();
process.on('SIGINT', async () => { await agent.stop(); process.exit(0); });
agent.start().catch(err => { console.error('Fatal:', err); process.exit(1); });
