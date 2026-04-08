'use client';
import { SimulationResult } from '@/hooks/useTransactionSimulator';

interface TransactionSimulatorProps {
  simulation: SimulationResult | null;
  isSimulating: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  actionLabel?: string;
  details?: { label: string; value: string }[];
}

export function TransactionSimulator({ simulation, isSimulating, onConfirm, onCancel, actionLabel = 'Confirm Transaction', details }: TransactionSimulatorProps) {
  return (
    <div className="glass-card p-0 overflow-hidden border-spectra-border-light">
      {/* Header */}
      <div className="px-6 py-5 border-b border-spectra-border flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isSimulating ? 'bg-spectra-amber/10 border border-spectra-amber/20' : simulation?.success ? 'bg-spectra-accent/10 border border-spectra-accent/20' : 'bg-spectra-danger/10 border border-spectra-danger/20'}`}>
          {isSimulating ? (
            <div className="w-5 h-5 border-2 border-spectra-amber/30 border-t-spectra-amber rounded-full animate-spin" />
          ) : simulation?.success ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#00E5A0" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FF5C5C" strokeWidth="2"><path d="M12 9v4M12 17h.01M12 3l9.5 16.5H2.5L12 3z"/></svg>
          )}
        </div>
        <div>
          <h3 className="font-display text-lg italic">
            {isSimulating ? 'Simulating...' : simulation?.success ? 'Simulation Passed' : 'Review Transaction'}
          </h3>
          <p className="text-[11px] text-spectra-text-muted">
            {isSimulating ? 'Previewing on-chain effects before signing' : simulation?.success ? 'Safe to proceed — no errors detected' : simulation?.error || 'Transaction preview'}
          </p>
        </div>
      </div>

      {/* Details */}
      {details && details.length > 0 && (
        <div className="px-6 py-4 border-b border-spectra-border space-y-3">
          {details.map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between">
              <span className="text-sm text-spectra-text-dim">{label}</span>
              <span className="text-sm font-medium font-mono">{value}</span>
            </div>
          ))}
        </div>
      )}

      {/* Simulation Results */}
      {simulation && !isSimulating && (
        <div className="px-6 py-4 space-y-4">
          {/* Fee & Compute */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-spectra-bg border border-spectra-border">
              <p className="text-[10px] text-spectra-text-muted uppercase tracking-wider mb-1">Est. Fee</p>
              <p className="text-sm font-mono font-medium">{simulation.estimatedFee.toFixed(6)} SOL</p>
            </div>
            <div className="p-3 rounded-lg bg-spectra-bg border border-spectra-border">
              <p className="text-[10px] text-spectra-text-muted uppercase tracking-wider mb-1">Compute Units</p>
              <p className="text-sm font-mono font-medium">{simulation.computeUnits.toLocaleString()}</p>
            </div>
          </div>

          {/* Warnings */}
          {simulation.warnings.length > 0 && (
            <div className="space-y-2">
              {simulation.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2 p-3 rounded-lg bg-spectra-amber/5 border border-spectra-amber/15">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFB547" strokeWidth="2" className="flex-shrink-0 mt-0.5"><path d="M12 9v4M12 17h.01M12 3l9.5 16.5H2.5L12 3z"/></svg>
                  <span className="text-xs text-spectra-amber">{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Logs preview */}
          {simulation.logs.length > 0 && (
            <details className="group">
              <summary className="text-xs text-spectra-text-muted cursor-pointer hover:text-spectra-text-dim transition-colors flex items-center gap-1">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="transition-transform group-open:rotate-90"><path d="M9 18l6-6-6-6"/></svg>
                Program logs ({simulation.logs.length})
              </summary>
              <div className="mt-2 p-3 rounded-lg bg-spectra-bg border border-spectra-border max-h-32 overflow-y-auto">
                {simulation.logs.slice(0, 20).map((log, i) => (
                  <p key={i} className="text-[10px] font-mono text-spectra-text-muted leading-relaxed break-all">
                    {log}
                  </p>
                ))}
              </div>
            </details>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="px-6 py-4 border-t border-spectra-border flex gap-3">
        <button onClick={onCancel} className="btn-secondary flex-1 py-2.5 text-sm" disabled={isSimulating}>
          Cancel
        </button>
        <button onClick={onConfirm} disabled={isSimulating || (simulation !== null && !simulation.success)}
          className="btn-primary flex-1 py-2.5 text-sm disabled:opacity-40 disabled:cursor-not-allowed">
          {isSimulating ? (
            <span className="flex items-center justify-center gap-2">
              <div className="w-3.5 h-3.5 border-2 border-spectra-bg/30 border-t-spectra-bg rounded-full animate-spin" />
              Simulating...
            </span>
          ) : actionLabel}
        </button>
      </div>
    </div>
  );
}
