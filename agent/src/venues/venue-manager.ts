import { Connection, Keypair, PublicKey, Transaction, sendAndConfirmTransaction } from '@solana/web3.js';
import { KaminoMarket, KaminoAction, VanillaObligation, PROGRAM_ID as KLEND_PROGRAM_ID } from '@kamino-finance/klend-sdk';
import Decimal from 'decimal.js';
import { CONFIG } from '../config';

// Venue IDs matching on-chain enum
export enum VenueType {
  Idle = 0,
  KaminoUsdcLend = 1,
  KaminoSolLend = 2,
  JupiterJlp = 3,
  KaminoJlpMultiply = 4,
}

export const VENUE_NAMES: Record<number, string> = {
  0: 'Idle (Vault)',
  1: 'Kamino USDC Lending',
  2: 'Kamino SOL Lending',
  3: 'Jupiter JLP',
  4: 'Kamino JLP Multiply',
};

/**
 * VenueManager handles real protocol interactions.
 * 
 * Flow: Agent calls authorize_deployment on Spectra program to pull USDC from vault,
 * then uses this manager to deploy into actual venues via their SDKs.
 */
export class VenueManager {
  private connection: Connection;
  private agentKeypair: Keypair;
  private kaminoMarket: KaminoMarket | null = null;

  constructor(connection: Connection, agentKeypair: Keypair) {
    this.connection = connection;
    this.agentKeypair = agentKeypair;
  }

  async initialize(): Promise<void> {
    try {
      this.kaminoMarket = await KaminoMarket.load(
        this.connection,
        new PublicKey(CONFIG.kaminoMainMarket)
      );
      await this.kaminoMarket.loadReserves();
      console.log('  ✓ Kamino market loaded');
    } catch (err) {
      console.warn('  ⚠ Could not load Kamino market:', err);
    }
  }

  /**
   * Deposit USDC into Kamino lending market.
   * Uses klend-sdk KaminoAction.buildDepositTxns for real integration.
   */
  async depositToKaminoUsdcLend(amountUsdc: number): Promise<string> {
    if (!this.kaminoMarket) throw new Error('Kamino market not loaded');

    console.log(`    → Depositing ${amountUsdc / 1e6} USDC into Kamino Lending...`);

    const kaminoAction = await KaminoAction.buildDepositTxns(
      this.kaminoMarket,
      new Decimal(amountUsdc).div(1e6).toString(), // amount in human-readable
      'USDC',
      this.agentKeypair.publicKey,
      new VanillaObligation(KLEND_PROGRAM_ID),
      0,    // extra compute
      true, // include ATA init
    );

    const instructions = [
      ...kaminoAction.setupIxs,
      ...kaminoAction.lendingIxs,
      ...kaminoAction.cleanupIxs,
    ];

    const tx = new Transaction().add(...instructions);
    const sig = await sendAndConfirmTransaction(this.connection, tx, [this.agentKeypair]);
    console.log(`    ✅ Kamino USDC deposit: ${sig}`);
    return sig;
  }

  /**
   * Deposit SOL into Kamino lending market.
   * Requires prior USDC→SOL swap via Jupiter.
   */
  async depositToKaminoSolLend(amountSol: number): Promise<string> {
    if (!this.kaminoMarket) throw new Error('Kamino market not loaded');

    console.log(`    → Depositing ${amountSol / 1e9} SOL into Kamino SOL Lending...`);

    const kaminoAction = await KaminoAction.buildDepositTxns(
      this.kaminoMarket,
      new Decimal(amountSol).div(1e9).toString(),
      'SOL',
      this.agentKeypair.publicKey,
      new VanillaObligation(KLEND_PROGRAM_ID),
      0, true,
    );

    const instructions = [
      ...kaminoAction.setupIxs,
      ...kaminoAction.lendingIxs,
      ...kaminoAction.cleanupIxs,
    ];

    const tx = new Transaction().add(...instructions);
    const sig = await sendAndConfirmTransaction(this.connection, tx, [this.agentKeypair]);
    console.log(`    ✅ Kamino SOL deposit: ${sig}`);
    return sig;
  }

  /**
   * Swap tokens via Jupiter Ultra API.
   * Returns the output amount and transaction signature.
   */
  async jupiterSwap(
    inputMint: string,
    outputMint: string,
    amountLamports: number,
  ): Promise<{ outputAmount: number; sig: string }> {
    console.log(`    → Jupiter swap: ${amountLamports} of ${inputMint.slice(0, 8)}... → ${outputMint.slice(0, 8)}...`);

    // Step 1: Get quote
    const quoteUrl = `https://quote-api.jup.ag/v6/quote?inputMint=${inputMint}&outputMint=${outputMint}&amount=${amountLamports}&slippageBps=50`;
    const quoteRes = await fetch(quoteUrl);
    const quoteData = await quoteRes.json();

    if (!quoteData.outAmount) {
      throw new Error(`Jupiter quote failed: ${JSON.stringify(quoteData)}`);
    }

    // Step 2: Get swap transaction
    const swapRes = await fetch('https://quote-api.jup.ag/v6/swap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        quoteResponse: quoteData,
        userPublicKey: this.agentKeypair.publicKey.toBase58(),
        wrapAndUnwrapSol: true,
      }),
    });
    const swapData = await swapRes.json();

    // Step 3: Deserialize, sign, send
    const txBuf = Buffer.from(swapData.swapTransaction, 'base64');
    const tx = Transaction.from(txBuf);
    tx.sign(this.agentKeypair);

    const sig = await this.connection.sendRawTransaction(tx.serialize());
    await this.connection.confirmTransaction(sig, 'confirmed');

    console.log(`    ✅ Jupiter swap done: ${sig} (output: ${quoteData.outAmount})`);
    return { outputAmount: parseInt(quoteData.outAmount), sig };
  }

  /**
   * Buy JLP tokens via Jupiter swap (USDC → JLP).
   */
  async buyJlp(amountUsdc: number): Promise<{ jlpAmount: number; sig: string }> {
    console.log(`    → Buying JLP with ${amountUsdc / 1e6} USDC...`);
    const result = await this.jupiterSwap(CONFIG.usdcMint, CONFIG.jlpMint, amountUsdc);
    return { jlpAmount: result.outputAmount, sig: result.sig };
  }

  /**
   * Sell JLP tokens via Jupiter swap (JLP → USDC).
   */
  async sellJlp(amountJlp: number): Promise<{ usdcAmount: number; sig: string }> {
    console.log(`    → Selling ${amountJlp} JLP for USDC...`);
    const result = await this.jupiterSwap(CONFIG.jlpMint, CONFIG.usdcMint, amountJlp);
    return { usdcAmount: result.outputAmount, sig: result.sig };
  }

  /**
   * Withdraw from Kamino lending.
   */
  async withdrawFromKaminoLend(tokenSymbol: string, amount: string): Promise<string> {
    if (!this.kaminoMarket) throw new Error('Kamino market not loaded');

    console.log(`    → Withdrawing ${amount} ${tokenSymbol} from Kamino...`);

    const kaminoAction = await KaminoAction.buildWithdrawTxns(
      this.kaminoMarket,
      amount,
      tokenSymbol,
      this.agentKeypair.publicKey,
      new VanillaObligation(KLEND_PROGRAM_ID),
      0, true,
    );

    const instructions = [
      ...kaminoAction.setupIxs,
      ...kaminoAction.lendingIxs,
      ...kaminoAction.cleanupIxs,
    ];

    const tx = new Transaction().add(...instructions);
    const sig = await sendAndConfirmTransaction(this.connection, tx, [this.agentKeypair]);
    console.log(`    ✅ Kamino withdraw: ${sig}`);
    return sig;
  }
}
