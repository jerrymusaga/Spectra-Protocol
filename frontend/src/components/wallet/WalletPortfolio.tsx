'use client';
import { useWalletPortfolio, TokenBalance } from '@/hooks/useWalletPortfolio';
import { useWallet } from '@solana/wallet-adapter-react';
import { formatCompact } from '@/lib/utils';

export function WalletPortfolio() {
  const { connected, publicKey } = useWallet();
  const portfolio = useWalletPortfolio();

  if (!connected) {
    return (
      <div className="glass-card p-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-spectra-surface border border-spectra-border flex items-center justify-center mx-auto mb-4">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-spectra-text-muted"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M16 12h.01"/></svg>
        </div>
        <h3 className="font-display text-xl italic mb-2 text-spectra-text-dim">Connect Wallet</h3>
        <p className="text-sm text-spectra-text-muted">Connect your Solflare wallet to view portfolio analytics.</p>
      </div>
    );
  }

  const addr = publicKey?.toBase58() || '';
  const shortAddr = `${addr.slice(0, 4)}...${addr.slice(-4)}`;

  return (
    <div className="space-y-4">
      {/* Summary Card */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-xs text-spectra-text-muted uppercase tracking-wider mb-1">Total Portfolio Value</p>
            <p className="text-3xl font-display italic text-spectra-accent">
              {portfolio.isLoading ? '...' : `$${portfolio.totalUsdValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}`}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-mono text-spectra-text-muted">{shortAddr}</p>
            <button onClick={portfolio.refresh} disabled={portfolio.isLoading}
              className="text-[10px] text-spectra-accent hover:text-spectra-accent-dim transition-colors mt-1 inline-flex items-center gap-1">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={portfolio.isLoading ? 'animate-spin' : ''}><path d="M1 4v6h6M23 20v-6h-6"/><path d="M20.49 9A9 9 0 005.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 013.51 15"/></svg>
              {portfolio.isLoading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        {/* SOL Balance */}
        <div className="flex items-center gap-4 p-4 rounded-xl bg-spectra-bg border border-spectra-border mb-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#9945FF]/20 to-[#14F195]/20 flex items-center justify-center">
            <span className="text-lg font-bold bg-gradient-to-br from-[#9945FF] to-[#14F195] bg-clip-text text-transparent">S</span>
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm">Solana</span>
              <span className="font-medium text-sm">{portfolio.solBalance.toFixed(4)} SOL</span>
            </div>
            <div className="flex items-center justify-between mt-0.5">
              <span className="text-[11px] text-spectra-text-muted">SOL · ${portfolio.solUsdPrice}</span>
              <span className="text-[11px] text-spectra-text-muted">${portfolio.solUsdValue.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Token Holdings */}
        {portfolio.tokens.length > 0 && (
          <div className="space-y-2">
            {portfolio.tokens.map((token) => (
              <TokenRow key={token.mint} token={token} />
            ))}
          </div>
        )}

        {portfolio.tokens.length === 0 && !portfolio.isLoading && (
          <div className="text-center py-4">
            <p className="text-xs text-spectra-text-muted">No SPL tokens found</p>
          </div>
        )}

        {/* Portfolio allocation bar */}
        {portfolio.totalUsdValue > 0 && (
          <div className="mt-4 pt-4 border-t border-spectra-border">
            <p className="text-[10px] text-spectra-text-muted uppercase tracking-wider mb-2">Allocation</p>
            <div className="flex h-2.5 rounded-full overflow-hidden bg-spectra-bg gap-px">
              <div className="h-full rounded-l-full" style={{
                width: `${(portfolio.solUsdValue / portfolio.totalUsdValue * 100).toFixed(1)}%`,
                background: 'linear-gradient(90deg, #9945FF, #14F195)',
              }} />
              {portfolio.tokens.map(t => (
                <div key={t.mint} className="h-full" style={{
                  width: `${(t.usdValue / portfolio.totalUsdValue * 100).toFixed(1)}%`,
                  backgroundColor: t.color,
                }} />
              ))}
            </div>
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-gradient-to-r from-[#9945FF] to-[#14F195]" />
                <span className="text-[10px] text-spectra-text-muted">SOL {(portfolio.solUsdValue / portfolio.totalUsdValue * 100).toFixed(0)}%</span>
              </div>
              {portfolio.tokens.map(t => (
                <div key={t.mint} className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: t.color }} />
                  <span className="text-[10px] text-spectra-text-muted">{t.symbol} {(t.usdValue / portfolio.totalUsdValue * 100).toFixed(0)}%</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {portfolio.lastUpdated && (
          <p className="text-[10px] text-spectra-text-muted mt-3 text-right">
            Last updated: {new Date(portfolio.lastUpdated).toLocaleTimeString()}
          </p>
        )}

        {portfolio.error && (
          <div className="mt-3 p-3 rounded-lg bg-spectra-danger/5 border border-spectra-danger/15">
            <p className="text-xs text-spectra-danger">{portfolio.error}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function TokenRow({ token }: { token: TokenBalance }) {
  return (
    <div className="flex items-center gap-4 p-3 rounded-xl bg-spectra-bg/50 border border-spectra-border/50 hover:border-spectra-border transition-colors">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold" style={{ backgroundColor: `${token.color}20`, color: token.color }}>
        {token.icon}
      </div>
      <div className="flex-1">
        <div className="flex items-center justify-between">
          <span className="font-medium text-sm">{token.name}</span>
          <span className="font-medium text-sm">{token.uiAmount.toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
        </div>
        <div className="flex items-center justify-between mt-0.5">
          <span className="text-[11px] text-spectra-text-muted">{token.symbol} · {token.mint.slice(0, 6)}...</span>
          <span className="text-[11px] text-spectra-text-muted">${token.usdValue.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
