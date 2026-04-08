'use client';
import { useWallet } from '@solana/wallet-adapter-react';
import { useCallback, useEffect, useState } from 'react';

interface WalletModalProps {
  open: boolean;
  onClose: () => void;
}

export function WalletModal({ open, onClose }: WalletModalProps) {
  const { wallets, select, connect, connected, connecting, publicKey, disconnect } = useWallet();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  const handleSelect = useCallback(async (walletName: string) => {
    const wallet = wallets.find(w => w.adapter.name === walletName);
    if (!wallet) return;
    select(wallet.adapter.name);
    // select() sets the wallet, but we need connect() to trigger the popup
    try {
      await connect();
    } catch {
      // User rejected or wallet not installed — error handled by onError in provider
    }
  }, [wallets, select, connect]);

  const handleCopyAddress = useCallback(() => {
    if (!publicKey) return;
    navigator.clipboard.writeText(publicKey.toBase58());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [publicKey]);

  const handleDisconnect = useCallback(() => {
    disconnect();
    onClose();
  }, [disconnect, onClose]);

  if (!open) return null;

  const addr = publicKey?.toBase58();
  const shortAddr = addr ? `${addr.slice(0, 4)}...${addr.slice(-4)}` : '';

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className="relative w-full max-w-md mx-4 animate-slide-up" style={{ opacity: 1 }} onClick={e => e.stopPropagation()}>
        <div className="glass-card p-0 overflow-hidden border-spectra-border-light">
          {/* Header */}
          <div className="relative px-8 pt-8 pb-6 border-b border-spectra-border">
            <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-spectra-surface flex items-center justify-center text-spectra-text-muted hover:text-spectra-text transition-colors">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
            {!connected ? (
              <>
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-spectra-accent/20 to-spectra-accent/5 border border-spectra-accent/20 flex items-center justify-center mb-4">
                  <svg width="24" height="24" viewBox="0 0 16 16" fill="none"><path d="M8 1L14 5V11L8 15L2 11V5L8 1Z" stroke="#00E5A0" strokeWidth="1.5" fill="none"/><path d="M8 5L11 7V11L8 13L5 11V7L8 5Z" fill="#00E5A0"/></svg>
                </div>
                <h2 className="font-display text-2xl italic mb-1">Connect to Spectra</h2>
                <p className="text-sm text-spectra-text-dim">Choose your wallet to start earning verified yield.</p>
              </>
            ) : (
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-spectra-accent to-spectra-accent-dim flex items-center justify-center">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#06060B" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>
                </div>
                <div>
                  <h2 className="font-display text-2xl italic mb-0.5">Connected</h2>
                  <p className="text-sm text-spectra-text-dim font-mono">{shortAddr}</p>
                </div>
              </div>
            )}
          </div>

          {/* Body */}
          <div className="px-8 py-6 max-h-[60vh] overflow-y-auto">
            {!connected ? (
              <div className="space-y-3">
                {/* Solflare — featured */}
                {wallets.filter(w => w.adapter.name === 'Solflare').map(w => (
                  <button key={w.adapter.name} onClick={() => handleSelect(w.adapter.name)}
                    disabled={connecting}
                    className="w-full flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-[#FC9C1C]/10 to-transparent border border-[#FC9C1C]/25 hover:border-[#FC9C1C]/50 transition-all group relative overflow-hidden">
                    <div className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0 bg-[#FC9C1C]/20 flex items-center justify-center">
                      {w.adapter.icon ? (
                        <img src={w.adapter.icon} alt={w.adapter.name} width={28} height={28} />
                      ) : (
                        <span className="text-[#FC9C1C] font-bold text-lg">S</span>
                      )}
                    </div>
                    <div className="flex-1 text-left">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{w.adapter.name}</span>
                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-[#FC9C1C]/15 text-[#FC9C1C] font-medium tracking-wide">RECOMMENDED</span>
                      </div>
                      <p className="text-[11px] text-spectra-text-muted mt-0.5">Deep integration with tx simulation & deep links</p>
                    </div>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-spectra-text-muted group-hover:text-[#FC9C1C] transition-colors"><path d="M9 18l6-6-6-6"/></svg>
                  </button>
                ))}

                {/* Other wallets */}
                {wallets.filter(w => w.adapter.name !== 'Solflare').map(w => (
                  <button key={w.adapter.name} onClick={() => handleSelect(w.adapter.name)}
                    disabled={connecting}
                    className="w-full flex items-center gap-4 p-4 rounded-xl bg-spectra-surface border border-spectra-border hover:border-spectra-border-light transition-all group">
                    <div className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0 bg-spectra-bg flex items-center justify-center">
                      {w.adapter.icon ? (
                        <img src={w.adapter.icon} alt={w.adapter.name} width={28} height={28} />
                      ) : (
                        <span className="text-spectra-text-muted font-bold text-lg">{w.adapter.name[0]}</span>
                      )}
                    </div>
                    <span className="font-medium text-sm flex-1 text-left">{w.adapter.name}</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-spectra-text-muted"><path d="M9 18l6-6-6-6"/></svg>
                  </button>
                ))}

                {connecting && (
                  <div className="flex items-center justify-center gap-3 py-4 text-spectra-text-dim text-sm">
                    <div className="w-4 h-4 border-2 border-spectra-accent/30 border-t-spectra-accent rounded-full animate-spin" />
                    Connecting...
                  </div>
                )}

                {/* Install Solflare prompt */}
                {wallets.length === 0 && (
                  <div className="text-center py-6">
                    <p className="text-spectra-text-dim text-sm mb-4">No wallet detected</p>
                    <a href="https://solflare.com/download" target="_blank" rel="noopener noreferrer"
                      className="btn-primary inline-flex items-center gap-2 text-sm">
                      Install Solflare
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {/* Connected actions */}
                <button onClick={handleCopyAddress}
                  className="w-full flex items-center gap-3 p-4 rounded-xl bg-spectra-surface border border-spectra-border hover:border-spectra-border-light transition-all">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-spectra-text-muted"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                  <span className="text-sm font-medium flex-1 text-left">{copied ? 'Copied!' : 'Copy Address'}</span>
                  <span className="text-xs font-mono text-spectra-text-muted">{shortAddr}</span>
                </button>

                <a href={`https://solscan.io/account/${addr}?cluster=devnet`} target="_blank" rel="noopener noreferrer"
                  className="w-full flex items-center gap-3 p-4 rounded-xl bg-spectra-surface border border-spectra-border hover:border-spectra-border-light transition-all">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-spectra-text-muted"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                  <span className="text-sm font-medium flex-1 text-left">View on Solscan</span>
                </a>

                <a href="/wallet"
                  className="w-full flex items-center gap-3 p-4 rounded-xl bg-spectra-accent/10 border border-spectra-accent/20 hover:border-spectra-accent/40 transition-all">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00E5A0" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M16 12h.01"/></svg>
                  <span className="text-sm font-medium flex-1 text-left text-spectra-accent">Wallet Command Center</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#00E5A0" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
                </a>

                <button onClick={handleDisconnect}
                  className="w-full flex items-center gap-3 p-4 rounded-xl bg-spectra-surface border border-spectra-border hover:border-spectra-danger/40 transition-all group">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-spectra-text-muted group-hover:text-spectra-danger"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>
                  <span className="text-sm font-medium flex-1 text-left group-hover:text-spectra-danger transition-colors">Disconnect</span>
                </button>
              </div>
            )}
          </div>

          {/* Footer */}
          {!connected && (
            <div className="px-8 pb-6">
              <div className="flex items-center gap-2 p-3 rounded-lg bg-spectra-bg text-[11px] text-spectra-text-muted">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-shrink-0"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                <span>Spectra never asks for your seed phrase. Only connect on <strong className="text-spectra-text-dim">spectra-protocol.xyz</strong></span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
