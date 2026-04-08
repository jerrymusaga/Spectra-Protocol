'use client';
import { useState, useCallback } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useConnection } from '@solana/wallet-adapter-react';
import { Transaction, SystemProgram, LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js';
import { useTransactionSimulator } from '@/hooks/useTransactionSimulator';
import { TransactionSimulator } from './TransactionSimulator';
import { generateSolflareDeepLink } from '@/lib/deep-links';

type TxStep = 'configure' | 'simulate' | 'sign' | 'confirmed' | 'error';

interface TransactionBuilderProps {
  fundId?: string;
  fundName?: string;
  action: 'deposit' | 'withdraw' | 'fork';
  onComplete?: (signature: string) => void;
  onCancel?: () => void;
  defaultAmount?: number;
}

const ACTION_CONFIG = {
  deposit: { title: 'Deposit to Vault', icon: '↓', color: '#00E5A0', verb: 'Deposit' },
  withdraw: { title: 'Withdraw from Vault', icon: '↑', color: '#FFB547', verb: 'Withdraw' },
  fork: { title: 'Fork Strategy', icon: '⑂', color: '#6082FF', verb: 'Fork' },
};

export function TransactionBuilder({ fundId, fundName, action, onComplete, onCancel, defaultAmount }: TransactionBuilderProps) {
  const { publicKey, sendTransaction, connected } = useWallet();
  const { connection } = useConnection();
  const { simulation, isSimulating, simulate, reset } = useTransactionSimulator();
  const [step, setStep] = useState<TxStep>('configure');
  const [amount, setAmount] = useState(defaultAmount ? String(defaultAmount) : '');
  const [signature, setSignature] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const config = ACTION_CONFIG[action];

  const buildTransaction = useCallback(async (): Promise<Transaction | null> => {
    if (!publicKey) return null;
    const lamports = Math.floor(parseFloat(amount || '0') * LAMPORTS_PER_SOL);
    if (lamports <= 0) return null;

    const tx = new Transaction();

    if (action === 'fork') {
      // Fork fee — small SOL transfer
      tx.add(SystemProgram.transfer({
        fromPubkey: publicKey,
        toPubkey: new PublicKey('11111111111111111111111111111112'), // Placeholder — would be fund creator
        lamports: Math.min(lamports, 1_000_000), // 0.001 SOL fork fee
      }));
    } else {
      // Deposit/withdraw — transfer to/from vault PDA
      tx.add(SystemProgram.transfer({
        fromPubkey: publicKey,
        toPubkey: new PublicKey('11111111111111111111111111111112'), // Placeholder vault PDA
        lamports,
      }));
    }

    return tx;
  }, [publicKey, amount, action]);

  const handleSimulate = useCallback(async () => {
    const tx = await buildTransaction();
    if (!tx) return;
    setStep('simulate');
    await simulate(tx);
  }, [buildTransaction, simulate]);

  const handleSign = useCallback(async () => {
    if (!publicKey) return;
    setStep('sign');
    setIsSending(true);
    setError(null);

    try {
      const tx = await buildTransaction();
      if (!tx) throw new Error('Failed to build transaction');

      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;
      tx.feePayer = publicKey;

      const sig = await sendTransaction(tx, connection);

      // Wait for confirmation
      await connection.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight }, 'confirmed');

      setSignature(sig);
      setStep('confirmed');
      onComplete?.(sig);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transaction failed');
      setStep('error');
    } finally {
      setIsSending(false);
    }
  }, [publicKey, buildTransaction, connection, sendTransaction, onComplete]);

  const handleReset = useCallback(() => {
    setStep('configure');
    setSignature(null);
    setError(null);
    reset();
  }, [reset]);

  if (!connected) {
    return (
      <div className="glass-card p-6 text-center">
        <p className="text-spectra-text-dim text-sm">Connect your wallet to {config.verb.toLowerCase()}.</p>
      </div>
    );
  }

  // ── Configure Step ──
  if (step === 'configure') {
    return (
      <div className="glass-card p-0 overflow-hidden border-spectra-border-light">
        <div className="px-6 py-5 border-b border-spectra-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg" style={{ backgroundColor: `${config.color}15`, color: config.color, border: `1px solid ${config.color}30` }}>
              {config.icon}
            </div>
            <div>
              <h3 className="font-display text-lg italic">{config.title}</h3>
              {fundName && <p className="text-[11px] text-spectra-text-muted">{fundName}</p>}
            </div>
          </div>
        </div>

        <div className="px-6 py-5 space-y-4">
          {action !== 'fork' ? (
            <div>
              <label className="text-sm text-spectra-text-dim mb-2 block">
                Amount ({action === 'deposit' ? 'SOL' : 'shares'})
              </label>
              <div className="relative">
                <input
                  type="number" step="0.01" min="0" value={amount}
                  onChange={e => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="input-field text-2xl font-display italic pr-16"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-spectra-text-muted text-sm font-mono">
                  {action === 'deposit' ? 'SOL' : 'shares'}
                </span>
              </div>
              {action === 'deposit' && (
                <div className="flex items-center gap-2 mt-2">
                  {[0.1, 0.5, 1, 5].map(v => (
                    <button key={v} onClick={() => setAmount(String(v))}
                      className="px-3 py-1.5 rounded-lg text-xs font-mono bg-spectra-surface border border-spectra-border hover:border-spectra-accent/30 hover:text-spectra-accent transition-all">
                      {v} SOL
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-spectra-bg border border-spectra-border">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-spectra-text-dim">Fork Fee</span>
                <span className="text-sm font-mono font-medium">0.001 SOL</span>
              </div>
              <p className="text-[11px] text-spectra-text-muted">One-time fee to clone this strategy configuration. You&apos;ll get a new vault with identical signal rules.</p>
            </div>
          )}

          {/* Transaction preview */}
          <div className="p-4 rounded-xl bg-spectra-surface border border-spectra-border space-y-2">
            <p className="text-[10px] text-spectra-text-muted uppercase tracking-wider">Transaction Preview</p>
            <div className="flex items-center justify-between text-sm">
              <span className="text-spectra-text-dim">Action</span>
              <span className="font-medium" style={{ color: config.color }}>{config.verb}</span>
            </div>
            {action !== 'fork' && amount && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-spectra-text-dim">Amount</span>
                <span className="font-mono">{amount} {action === 'deposit' ? 'SOL' : 'shares'}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-sm">
              <span className="text-spectra-text-dim">Network</span>
              <span className="font-mono text-spectra-text-muted">Solana Devnet</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-spectra-text-dim">Est. Fee</span>
              <span className="font-mono text-spectra-text-muted">~0.000005 SOL</span>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-spectra-border flex gap-3">
          {onCancel && (
            <button onClick={onCancel} className="btn-secondary flex-1 py-2.5 text-sm">Cancel</button>
          )}
          <button onClick={handleSimulate}
            disabled={action !== 'fork' && (!amount || parseFloat(amount) <= 0)}
            className="btn-primary flex-1 py-2.5 text-sm disabled:opacity-40 disabled:cursor-not-allowed">
            Simulate Transaction
          </button>
        </div>
      </div>
    );
  }

  // ── Simulate Step ──
  if (step === 'simulate') {
    return (
      <TransactionSimulator
        simulation={simulation}
        isSimulating={isSimulating}
        onConfirm={handleSign}
        onCancel={handleReset}
        actionLabel={`Sign & ${config.verb}`}
        details={[
          { label: 'Action', value: config.verb },
          ...(action !== 'fork' ? [{ label: 'Amount', value: `${amount} ${action === 'deposit' ? 'SOL' : 'shares'}` }] : []),
          { label: 'Fund', value: fundName || fundId || 'N/A' },
        ]}
      />
    );
  }

  // ── Signing Step ──
  if (step === 'sign') {
    return (
      <div className="glass-card p-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-spectra-amber/10 border border-spectra-amber/20 flex items-center justify-center mx-auto mb-4">
          <div className="w-6 h-6 border-2 border-spectra-amber/30 border-t-spectra-amber rounded-full animate-spin" />
        </div>
        <h3 className="font-display text-2xl italic mb-2">Awaiting Signature</h3>
        <p className="text-sm text-spectra-text-dim mb-1">Please approve the transaction in your wallet.</p>
        <p className="text-[11px] text-spectra-text-muted">Check your Solflare wallet for the signing prompt.</p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-spectra-surface border border-spectra-border text-xs text-spectra-text-muted">
            <div className="w-2 h-2 rounded-full bg-spectra-amber animate-pulse" />
            Pending signature...
          </div>
        </div>
      </div>
    );
  }

  // ── Confirmed Step ──
  if (step === 'confirmed' && signature) {
    const explorerUrl = `https://solscan.io/tx/${signature}?cluster=devnet`;
    const solflareUrl = generateSolflareDeepLink('tx', { signature });

    return (
      <div className="glass-card p-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-spectra-accent/20 border border-spectra-accent/30 flex items-center justify-center mx-auto mb-4">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#00E5A0" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>
        </div>
        <h3 className="font-display text-2xl italic mb-2">Transaction Confirmed</h3>
        <p className="text-sm text-spectra-text-dim mb-1">{config.verb} successful!</p>
        <p className="text-[10px] font-mono text-spectra-text-muted mb-6 break-all px-4">{signature}</p>

        <div className="flex flex-col gap-2 max-w-xs mx-auto">
          <a href={explorerUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary text-sm w-full flex items-center justify-center gap-2">
            View on Solscan
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
          </a>
          <a href={solflareUrl} target="_blank" rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium text-sm tracking-wide border border-[#FC9C1C]/30 text-[#FC9C1C] hover:border-[#FC9C1C]/60 transition-all">
            View in Solflare
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
          </a>
          <button onClick={handleReset} className="btn-primary text-sm w-full mt-2">{config.verb} More</button>
        </div>
      </div>
    );
  }

  // ── Error Step ──
  if (step === 'error') {
    return (
      <div className="glass-card p-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-spectra-danger/10 border border-spectra-danger/20 flex items-center justify-center mx-auto mb-4">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#FF5C5C" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </div>
        <h3 className="font-display text-2xl italic mb-2">Transaction Failed</h3>
        <p className="text-sm text-spectra-danger mb-4">{error}</p>
        <div className="flex gap-3 max-w-xs mx-auto">
          {onCancel && <button onClick={onCancel} className="btn-secondary flex-1 text-sm">Cancel</button>}
          <button onClick={handleReset} className="btn-primary flex-1 text-sm">Try Again</button>
        </div>
      </div>
    );
  }

  return null;
}
