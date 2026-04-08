'use client';
import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletPortfolio } from '@/components/wallet/WalletPortfolio';
import { TransactionHistory } from '@/components/wallet/TransactionHistory';
import { TransactionBuilder } from '@/components/wallet/TransactionBuilder';
import { WalletModal } from '@/components/wallet/WalletModal';
import { generateSolflareDeepLink } from '@/lib/deep-links';

type Tab = 'portfolio' | 'history' | 'transact';

export default function WalletPage() {
  const { connected, publicKey, wallet } = useWallet();
  const [tab, setTab] = useState<Tab>('portfolio');
  const [showConnect, setShowConnect] = useState(false);
  const [txAction, setTxAction] = useState<'deposit' | 'withdraw'>('deposit');

  const addr = publicKey?.toBase58();
  const shortAddr = addr ? `${addr.slice(0, 4)}...${addr.slice(-4)}` : '';

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <WalletModal open={showConnect} onClose={() => setShowConnect(false)} />

      {/* Header */}
      <div className="flex flex-col md:flex-row items-start justify-between gap-6 mb-10">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-spectra-surface border border-spectra-border mb-4">
            <div className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-spectra-accent animate-pulse' : 'bg-spectra-text-muted'}`} />
            <span className="text-xs font-medium text-spectra-text-dim tracking-wide">
              {connected ? `CONNECTED · ${wallet?.adapter.name?.toUpperCase()}` : 'NOT CONNECTED'}
            </span>
          </div>
          <h1 className="font-display text-5xl italic mb-2">Wallet Command Center</h1>
          <p className="text-spectra-text-dim">
            {connected
              ? 'Full portfolio analytics, transaction history, and signing flows.'
              : 'Connect your Solflare wallet to unlock the full experience.'}
          </p>
        </div>

        {connected ? (
          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="glass-card px-4 py-3">
              <p className="text-[10px] text-spectra-text-muted uppercase tracking-wider mb-0.5">Address</p>
              <p className="text-sm font-mono text-spectra-accent">{shortAddr}</p>
            </div>
            <div className="flex flex-col gap-2">
              <a href={`https://solscan.io/account/${addr}?cluster=devnet`} target="_blank" rel="noopener noreferrer"
                className="btn-secondary text-xs px-3 py-2 flex items-center gap-1.5">
                Solscan <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
              </a>
              <a href={generateSolflareDeepLink('account', { address: addr })} target="_blank" rel="noopener noreferrer"
                className="text-xs px-3 py-2 rounded-xl font-medium tracking-wide border border-[#FC9C1C]/30 text-[#FC9C1C] hover:border-[#FC9C1C]/50 transition-all text-center">
                Solflare
              </a>
            </div>
          </div>
        ) : (
          <button onClick={() => setShowConnect(true)} className="btn-primary flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M16 12h.01"/></svg>
            Connect Wallet
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 mb-8 border-b border-spectra-border pb-4">
        {([
          { key: 'portfolio' as const, label: 'Portfolio', icon: '◈' },
          { key: 'history' as const, label: 'Activity', icon: '◉' },
          { key: 'transact' as const, label: 'Transact', icon: '↗' },
        ]).map(({ key, label, icon }) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center gap-2 ${
              tab === key
                ? 'bg-spectra-accent/15 text-spectra-accent border border-spectra-accent/30'
                : 'text-spectra-text-muted hover:text-spectra-text hover:bg-spectra-surface border border-transparent'
            }`}>
            <span className="text-xs">{icon}</span> {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'portfolio' && (
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <WalletPortfolio />
          </div>
          <div className="space-y-4">
            {/* Quick actions */}
            <div className="glass-card p-6">
              <h3 className="font-display text-lg italic mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <button onClick={() => { setTxAction('deposit'); setTab('transact'); }}
                  className="w-full flex items-center gap-3 p-3 rounded-xl bg-spectra-accent/5 border border-spectra-accent/15 hover:border-spectra-accent/30 transition-all text-left">
                  <div className="w-8 h-8 rounded-lg bg-spectra-accent/10 flex items-center justify-center text-spectra-accent">↓</div>
                  <div><p className="text-sm font-medium">Deposit</p><p className="text-[10px] text-spectra-text-muted">Send SOL to a strategy vault</p></div>
                </button>
                <button onClick={() => { setTxAction('withdraw'); setTab('transact'); }}
                  className="w-full flex items-center gap-3 p-3 rounded-xl bg-spectra-surface border border-spectra-border hover:border-spectra-border-light transition-all text-left">
                  <div className="w-8 h-8 rounded-lg bg-spectra-amber/10 flex items-center justify-center text-spectra-amber">↑</div>
                  <div><p className="text-sm font-medium">Withdraw</p><p className="text-[10px] text-spectra-text-muted">Pull funds from a vault</p></div>
                </button>
                <a href="/marketplace"
                  className="w-full flex items-center gap-3 p-3 rounded-xl bg-spectra-surface border border-spectra-border hover:border-spectra-border-light transition-all text-left block">
                  <div className="w-8 h-8 rounded-lg bg-[#6082FF]/10 flex items-center justify-center text-[#6082FF]">⑂</div>
                  <div><p className="text-sm font-medium">Fork a Strategy</p><p className="text-[10px] text-spectra-text-muted">Clone a proven strategy</p></div>
                </a>
              </div>
            </div>

            {/* Wallet info */}
            {connected && (
              <div className="glass-card p-6">
                <h3 className="font-display text-lg italic mb-4">Wallet Details</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-spectra-text-muted">Provider</span>
                    <span className="font-medium">{wallet?.adapter.name}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-spectra-text-muted">Network</span>
                    <span className="font-mono text-xs text-spectra-text-dim">Devnet</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-spectra-text-muted">Address</span>
                    <span className="font-mono text-xs text-spectra-text-dim">{shortAddr}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'history' && <TransactionHistory />}

      {tab === 'transact' && (
        <div className="max-w-lg mx-auto">
          <div className="flex items-center gap-2 mb-6">
            <button onClick={() => setTxAction('deposit')}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${txAction === 'deposit' ? 'bg-spectra-accent/15 text-spectra-accent border border-spectra-accent/30' : 'bg-spectra-surface text-spectra-text-muted border border-spectra-border'}`}>
              Deposit
            </button>
            <button onClick={() => setTxAction('withdraw')}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${txAction === 'withdraw' ? 'bg-spectra-amber/15 text-spectra-amber border border-spectra-amber/30' : 'bg-spectra-surface text-spectra-text-muted border border-spectra-border'}`}>
              Withdraw
            </button>
          </div>
          <TransactionBuilder
            action={txAction}
            fundName="Spectra Vault"
            onComplete={(sig) => console.log('[Spectra] TX confirmed:', sig)}
          />
        </div>
      )}
    </div>
  );
}
