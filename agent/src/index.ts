/**
 * Spectra Agent — Off-chain execution engine
 *
 * Monitors signals, evaluates strategy rules, and executes
 * rebalances on-chain with verifiable receipts.
 */

import { Connection, Keypair, PublicKey, TransactionMessage, VersionedTransaction, ComputeBudgetProgram } from '@solana/web3.js';
import { loadAgentKeypair, createConnection, CONFIG } from './config';
import {
  PriceTracker,
  evaluateSignals,
  fetchBtcPrice,
  fetchLendingRate,
  fetchPoolUtilization,
  SignalRule,
  SignalType,
  Operator,
  SignalData,
} from './signals/evaluator';

// ═══════════════════════════════════════════
// Types matching on-chain state
// ═══════════════════════════════════════════

interface ManagedFund {
  publicKey: PublicKey;
  name: string;
  fundId: number;
  creator: PublicKey;
  signalRules: SignalRule[];
  activeRules: number;
  currentAllocations: [number, number, number];
  receiptCount: number;
  bump: number;
  forkedFrom: PublicKey | null;
}

// ═══════════════════════════════════════════
// Agent Core
// ═══════════════════════════════════════════

class SpectraAgent {
  private connection: Connection;
  private keypair: Keypair;
  private priceTracker: PriceTracker;
  private isRunning: boolean = false;

  constructor() {
    this.connection = createConnection();
    this.keypair = loadAgentKeypair();
    this.priceTracker = new PriceTracker();
  }

  async start(): Promise<void> {
    console.log('═══════════════════════════════════════');
    console.log('  SPECTRA AGENT — Execution Engine');
    console.log('═══════════════════════════════════════');
    console.log(`Agent pubkey: ${this.keypair.publicKey.toBase58()}`);
    console.log(`RPC: ${CONFIG.rpcUrl}`);
    console.log(`Program: ${CONFIG.programId.toBase58()}`);
    console.log(`Eval interval: ${CONFIG.evalIntervalMs}ms`);
    console.log('');

    // Check agent SOL balance
    const balance = await this.connection.getBalance(this.keypair.publicKey);
    console.log(`Agent SOL balance: ${balance / 1e9} SOL`);
    if (balance < 0.05 * 1e9) {
      console.warn('⚠ Low SOL balance. Fund agent wallet for transaction fees.');
      console.log(`  solana airdrop 2 ${this.keypair.publicKey.toBase58()} --url devnet`);
    }
    console.log('');

    this.isRunning = true;
    await this.runLoop();
  }

  async stop(): Promise<void> {
    this.isRunning = false;
    console.log('Agent stopping...');
  }

  private async runLoop(): Promise<void> {
    while (this.isRunning) {
      try {
        await this.tick();
      } catch (err) {
        console.error('[ERROR] Agent tick failed:', err);
      }
      await sleep(CONFIG.evalIntervalMs);
    }
  }

  private async tick(): Promise<void> {
    const timestamp = new Date().toISOString();
    console.log(`\n[${timestamp}] ─── Signal Check ───`);

    // 1. Fetch signal data
    const signalData = await this.fetchSignals();
    console.log(`  BTC 24h: ${signalData.btcMomentum24hBps !== null ? `${signalData.btcMomentum24hBps / 100}%` : 'insufficient data'}`);
    console.log(`  Lending APY: ${signalData.lendingRateApyBps / 100}%`);
    console.log(`  Pool Util: ${signalData.poolUtilizationBps / 100}%`);

    if (signalData.btcMomentum24hBps === null) {
      console.log('  ⏳ Waiting for 24h price history...');
      return;
    }

    // 2. Load managed funds
    const funds = await this.loadManagedFunds();
    console.log(`  Managing ${funds.length} fund(s)`);

    // 3. Evaluate each fund
    for (const fund of funds) {
      const result = evaluateSignals(fund.signalRules.slice(0, fund.activeRules), {
        btcMomentum24hBps: signalData.btcMomentum24hBps!,
        lendingRateApyBps: signalData.lendingRateApyBps,
        poolUtilizationBps: signalData.poolUtilizationBps,
      });

      if (result) {
        console.log(`\n  🔔 SIGNAL FIRED for "${fund.name}"`);
        console.log(`     Signal: ${SignalType[result.rule.signalType]}`);
        console.log(`     Value: ${result.signalValue / 100}% (threshold: ${result.rule.thresholdBps / 100}%)`);
        console.log(`     New allocation: [${result.rule.targetAllocations.join(', ')}]`);

        await this.executeRebalance(fund, result.rule, result.signalValue);
      } else {
        console.log(`  ✓ "${fund.name}" — no signals triggered`);
      }
    }
  }

  private async fetchSignals(): Promise<SignalData & { btcMomentum24hBps: number | null }> {
    // Fetch BTC price from Pyth
    try {
      const { price } = await fetchBtcPrice();
      this.priceTracker.record(price);
    } catch {
      console.warn('  ⚠ Failed to fetch BTC price');
    }

    const btcMomentum = this.priceTracker.get24hChangeBps();
    const lendingRate = await fetchLendingRate();
    const poolUtil = await fetchPoolUtilization();

    return {
      btcMomentum24hBps: btcMomentum,
      lendingRateApyBps: lendingRate,
      poolUtilizationBps: poolUtil,
    };
  }

  /**
   * Load all funds where this agent is the registered authority.
   * For hackathon: uses getProgramAccounts with memcmp filter on agent_authority field.
   */
  private async loadManagedFunds(): Promise<ManagedFund[]> {
    // TODO: Replace with actual getProgramAccounts call
    // For demo, return mock fund data
    return [
      {
        publicKey: PublicKey.default,
        name: 'Alpha Sentinel',
        fundId: 0,
        creator: PublicKey.default,
        signalRules: [
          {
            signalType: SignalType.BtcMomentum24h,
            operator: Operator.LessThan,
            thresholdBps: -500,
            targetAllocations: [8000, 1500, 500],
            isActive: true,
          },
          {
            signalType: SignalType.LendingRateApy,
            operator: Operator.GreaterThan,
            thresholdBps: 800,
            targetAllocations: [9000, 500, 500],
            isActive: true,
          },
          {
            signalType: SignalType.PoolUtilization,
            operator: Operator.GreaterThan,
            thresholdBps: 8000,
            targetAllocations: [3000, 4000, 3000],
            isActive: true,
          },
        ],
        activeRules: 3,
        currentAllocations: [6000, 2500, 1500],
        receiptCount: 0,
        bump: 255,
        forkedFrom: null,
      },
    ];
  }

  /**
   * Execute a rebalance transaction on-chain.
   * Calls the program's rebalance instruction, which creates a Receipt PDA.
   */
  private async executeRebalance(
    fund: ManagedFund,
    triggeredRule: SignalRule,
    signalValue: number,
  ): Promise<void> {
    console.log(`     📝 Building rebalance transaction...`);

    try {
      // Calculate amounts to move (simplified)
      const amountsToMove: [number, number, number] = [0, 0, 0];

      // Derive receipt PDA
      const [receiptPda] = PublicKey.findProgramAddressSync(
        [
          Buffer.from('receipt'),
          fund.publicKey.toBuffer(),
          Buffer.from(new Uint8Array(new BigUint64Array([BigInt(fund.receiptCount)]).buffer)),
        ],
        CONFIG.programId,
      );

      // Build instruction
      // TODO: Replace with actual Anchor program method call
      // const ix = await program.methods
      //   .rebalance(
      //     triggeredRule.targetAllocations,
      //     triggeredRule.signalType,
      //     signalValue,
      //     amountsToMove,
      //   )
      //   .accounts({
      //     agent: this.keypair.publicKey,
      //     fund: fund.publicKey,
      //     receipt: receiptPda,
      //     systemProgram: SystemProgram.programId,
      //   })
      //   .instruction();

      // const blockhash = await this.connection.getLatestBlockhash();
      // const message = new TransactionMessage({
      //   payerKey: this.keypair.publicKey,
      //   recentBlockhash: blockhash.blockhash,
      //   instructions: [
      //     ComputeBudgetProgram.setComputeUnitLimit({ units: 300_000 }),
      //     ix,
      //   ],
      // }).compileToV0Message();
      //
      // const tx = new VersionedTransaction(message);
      // tx.sign([this.keypair]);
      // const sig = await this.connection.sendTransaction(tx);
      // await this.connection.confirmTransaction(sig, 'confirmed');

      console.log(`     ✅ Rebalance executed (simulated)`);
      console.log(`     📜 Receipt #${fund.receiptCount} created`);
      fund.receiptCount++;

      // Sync forked funds
      await this.syncForkedFunds(fund, triggeredRule, signalValue);
    } catch (err) {
      console.error(`     ❌ Rebalance failed:`, err);
    }
  }

  /**
   * Sync all funds that forked from this fund.
   * Sends the same rebalance to each forked fund.
   */
  private async syncForkedFunds(
    sourceFund: ManagedFund,
    rule: SignalRule,
    signalValue: number,
  ): Promise<void> {
    // TODO: Query for funds where forked_from == sourceFund.publicKey
    // For each, call executeRebalance with the same parameters
    console.log(`     🔄 Syncing forked funds... (0 forks to sync)`);
  }
}

// ═══════════════════════════════════════════
// Utilities
// ═══════════════════════════════════════════

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ═══════════════════════════════════════════
// Entry point
// ═══════════════════════════════════════════

const agent = new SpectraAgent();

process.on('SIGINT', async () => {
  await agent.stop();
  process.exit(0);
});

agent.start().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
