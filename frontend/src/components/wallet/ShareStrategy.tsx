'use client';
import { useState } from 'react';
import { generateShareableUrl, generateSolflareShareUrl, generateQRCodeSVG, copyToClipboard } from '@/lib/deep-links';

interface ShareStrategyProps {
  fundId: string;
  fundName: string;
  open: boolean;
  onClose: () => void;
}

export function ShareStrategy({ fundId, fundName, open, onClose }: ShareStrategyProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'link' | 'solflare' | 'qr'>('link');

  if (!open) return null;

  const shareUrl = generateShareableUrl(fundId);
  const depositUrl = generateShareableUrl(fundId, 'deposit');
  const forkUrl = generateShareableUrl(fundId, 'fork');
  const solflareUrl = generateSolflareShareUrl(fundId, 'deposit');
  const solflareForkUrl = generateSolflareShareUrl(fundId, 'fork');
  const qrSvg = generateQRCodeSVG(solflareUrl, 200);

  const handleCopy = async (text: string, label: string) => {
    await copyToClipboard(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className="relative w-full max-w-lg mx-4 animate-slide-up" style={{ opacity: 1 }} onClick={e => e.stopPropagation()}>
        <div className="glass-card p-0 overflow-hidden border-spectra-border-light">
          {/* Header */}
          <div className="px-6 py-5 border-b border-spectra-border">
            <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-spectra-surface flex items-center justify-center text-spectra-text-muted hover:text-spectra-text transition-colors">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
            <h3 className="font-display text-2xl italic mb-1">Share Strategy</h3>
            <p className="text-sm text-spectra-text-dim">{fundName}</p>
          </div>

          {/* Tabs */}
          <div className="px-6 pt-4 flex items-center gap-2">
            {([['link', 'Direct Link'], ['solflare', 'Solflare Deep Link'], ['qr', 'QR Code']] as const).map(([key, label]) => (
              <button key={key} onClick={() => setActiveTab(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${activeTab === key ? 'bg-spectra-accent/15 text-spectra-accent border border-spectra-accent/30' : 'bg-spectra-surface text-spectra-text-muted border border-spectra-border'}`}>
                {label}
              </button>
            ))}
          </div>

          <div className="px-6 py-5">
            {activeTab === 'link' && (
              <div className="space-y-3">
                <LinkRow label="Strategy page" url={shareUrl} copied={copied === 'share'} onCopy={() => handleCopy(shareUrl, 'share')} />
                <LinkRow label="Direct deposit" url={depositUrl} copied={copied === 'deposit'} onCopy={() => handleCopy(depositUrl, 'deposit')} accent />
                <LinkRow label="Direct fork" url={forkUrl} copied={copied === 'fork'} onCopy={() => handleCopy(forkUrl, 'fork')} />
                <p className="text-[11px] text-spectra-text-muted mt-2">
                  Shareable URLs pre-fill the action when opened. Recipients can deposit or fork directly.
                </p>
              </div>
            )}

            {activeTab === 'solflare' && (
              <div className="space-y-3">
                <LinkRow label="Open in Solflare (deposit)" url={solflareUrl} copied={copied === 'sf-dep'} onCopy={() => handleCopy(solflareUrl, 'sf-dep')} accent />
                <LinkRow label="Open in Solflare (fork)" url={solflareForkUrl} copied={copied === 'sf-fork'} onCopy={() => handleCopy(solflareForkUrl, 'sf-fork')} />
                <div className="p-3 rounded-lg bg-[#FC9C1C]/5 border border-[#FC9C1C]/15 flex items-start gap-2 mt-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FC9C1C" strokeWidth="2" className="flex-shrink-0 mt-0.5"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
                  <span className="text-[11px] text-[#FC9C1C]">
                    These links open the strategy in Solflare&apos;s in-app browser. Works on both mobile and extension.
                  </span>
                </div>
              </div>
            )}

            {activeTab === 'qr' && (
              <div className="text-center">
                <div className="inline-block p-4 rounded-2xl bg-spectra-bg border border-spectra-border mb-4"
                  dangerouslySetInnerHTML={{ __html: qrSvg }} />
                <p className="text-sm text-spectra-text-dim mb-1">Scan with Solflare mobile</p>
                <p className="text-[11px] text-spectra-text-muted">Opens the strategy directly in the Solflare in-app browser for seamless mobile access.</p>
                <button onClick={() => handleCopy(solflareUrl, 'qr-url')}
                  className="btn-secondary text-xs mt-4 inline-flex items-center gap-2">
                  {copied === 'qr-url' ? 'Copied!' : 'Copy Link'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function LinkRow({ label, url, copied, onCopy, accent }: { label: string; url: string; copied: boolean; onCopy: () => void; accent?: boolean }) {
  return (
    <div className={`flex items-center gap-3 p-3 rounded-xl border ${accent ? 'bg-spectra-accent/5 border-spectra-accent/15' : 'bg-spectra-surface border-spectra-border'}`}>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-spectra-text-dim mb-0.5">{label}</p>
        <p className="text-[10px] font-mono text-spectra-text-muted truncate">{url}</p>
      </div>
      <button onClick={onCopy}
        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex-shrink-0 ${copied ? 'bg-spectra-accent/20 text-spectra-accent' : 'bg-spectra-bg border border-spectra-border text-spectra-text-dim hover:border-spectra-accent/30'}`}>
        {copied ? 'Copied!' : 'Copy'}
      </button>
    </div>
  );
}
