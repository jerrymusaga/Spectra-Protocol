'use client';
import { useTransactionHistory, ParsedTx } from '@/hooks/useTransactionHistory';
import { useWallet } from '@solana/wallet-adapter-react';
import { formatTimeAgo } from '@/lib/utils';
import { generateSolflareDeepLink } from '@/lib/deep-links';

const TYPE_CONFIG: Record<ParsedTx['type'], { icon: string; color: string; bg: string }> = {
  transfer: { icon: '↔', color: '#00E5A0', bg: 'rgba(0,229,160,0.1)' },
  swap: { icon: '⇄', color: '#6082FF', bg: 'rgba(96,130,255,0.1)' },
  defi: { icon: '◈', color: '#FFB547', bg: 'rgba(255,181,71,0.1)' },
  nft: { icon: '◆', color: '#C77DFF', bg: 'rgba(199,125,255,0.1)' },
  program: { icon: '⬡', color: '#5A5A70', bg: 'rgba(90,90,112,0.1)' },
  unknown: { icon: '•', color: '#5A5A70', bg: 'rgba(90,90,112,0.1)' },
};

export function TransactionHistory() {
  const { connected } = useWallet();
  const { transactions, isLoading, error, refresh } = useTransactionHistory(25);

  if (!connected) {
    return (
      <div className="glass-card p-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-spectra-surface border border-spectra-border flex items-center justify-center mx-auto mb-4">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-spectra-text-muted"><path d="M12 8v4l3 3"/><circle cx="12" cy="12" r="10"/></svg>
        </div>
        <h3 className="font-display text-xl italic mb-2 text-spectra-text-dim">Transaction History</h3>
        <p className="text-sm text-spectra-text-muted">Connect to view your on-chain activity.</p>
      </div>
    );
  }

  return (
    <div className="glass-card p-0 overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-spectra-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h3 className="font-display text-xl italic">Transaction History</h3>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-spectra-accent animate-pulse" />
            <span className="text-[10px] text-spectra-text-muted">LIVE</span>
          </div>
        </div>
        <button onClick={refresh} disabled={isLoading}
          className="text-xs text-spectra-text-muted hover:text-spectra-accent transition-colors flex items-center gap-1.5">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={isLoading ? 'animate-spin' : ''}><path d="M1 4v6h6M23 20v-6h-6"/><path d="M20.49 9A9 9 0 005.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 013.51 15"/></svg>
          Refresh
        </button>
      </div>

      {/* Transaction list */}
      <div className="max-h-[600px] overflow-y-auto">
        {isLoading && transactions.length === 0 && (
          <div className="flex items-center justify-center py-12 gap-3 text-spectra-text-dim text-sm">
            <div className="w-4 h-4 border-2 border-spectra-accent/30 border-t-spectra-accent rounded-full animate-spin" />
            Loading transactions...
          </div>
        )}

        {!isLoading && transactions.length === 0 && (
          <div className="text-center py-12">
            <p className="text-spectra-text-muted text-sm">No transactions found on devnet.</p>
            <p className="text-[11px] text-spectra-text-muted mt-1">Deposit SOL or interact with a protocol to see activity.</p>
          </div>
        )}

        {transactions.map((tx) => (
          <TxRow key={tx.signature} tx={tx} />
        ))}

        {error && (
          <div className="px-6 py-4 border-t border-spectra-border">
            <p className="text-xs text-spectra-danger">{error}</p>
          </div>
        )}
      </div>

      {/* Footer */}
      {transactions.length > 0 && (
        <div className="px-6 py-3 border-t border-spectra-border flex items-center justify-between">
          <span className="text-[10px] text-spectra-text-muted">{transactions.length} transactions loaded</span>
          <div className="flex items-center gap-3">
            <span className="text-[10px] text-spectra-text-muted">
              {transactions.filter(t => t.status === 'success').length} success · {transactions.filter(t => t.status === 'failed').length} failed
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

function TxRow({ tx }: { tx: ParsedTx }) {
  const config = TYPE_CONFIG[tx.type];
  const deepLink = generateSolflareDeepLink('tx', { signature: tx.signature });

  return (
    <div className="px-6 py-4 border-b border-spectra-border/50 hover:bg-spectra-surface/30 transition-colors group">
      <div className="flex items-start gap-3">
        {/* Type icon */}
        <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 text-sm font-medium mt-0.5"
          style={{ backgroundColor: config.bg, color: config.color }}>
          {config.icon}
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="font-medium text-sm">{tx.label}</span>
            <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-medium tracking-wide ${
              tx.status === 'success' ? 'bg-spectra-accent/10 text-spectra-accent' : 'bg-spectra-danger/10 text-spectra-danger'
            }`}>{tx.status}</span>
          </div>
          <p className="text-[11px] text-spectra-text-muted mb-1">{tx.description}</p>
          <div className="flex items-center gap-3 text-[10px] text-spectra-text-muted">
            <span className="font-mono">{tx.signature.slice(0, 8)}...{tx.signature.slice(-6)}</span>
            <span>{tx.timestamp ? formatTimeAgo(tx.timestamp) : 'pending'}</span>
            {tx.programs.length > 0 && (
              <span className="text-spectra-text-muted">{tx.programs.join(', ')}</span>
            )}
          </div>
        </div>

        {/* SOL change + links */}
        <div className="text-right flex-shrink-0">
          {tx.solChange !== 0 && (
            <p className={`text-sm font-mono font-medium ${tx.solChange > 0 ? 'text-spectra-accent' : 'text-spectra-danger'}`}>
              {tx.solChange > 0 ? '+' : ''}{tx.solChange.toFixed(4)} SOL
            </p>
          )}
          <p className="text-[10px] text-spectra-text-muted mt-0.5">Fee: {tx.fee.toFixed(6)}</p>
          <div className="flex items-center gap-2 mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <a href={tx.explorerUrl} target="_blank" rel="noopener noreferrer"
              className="text-[9px] text-spectra-accent hover:underline">Solscan</a>
            <a href={deepLink} target="_blank" rel="noopener noreferrer"
              className="text-[9px] text-[#FC9C1C] hover:underline">Solflare</a>
          </div>
        </div>
      </div>
    </div>
  );
}
