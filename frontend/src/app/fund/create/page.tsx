'use client';
import { useState } from 'react';
import { SIGNAL_LABELS } from '@/lib/mock-data';
const SIGNALS = [{ value: 'sol_momentum', label: 'SOL 24h Momentum' }, { value: 'usdc_lending_apy', label: 'USDC Lending APY' }, { value: 'jlp_apy', label: 'JLP APY' }, { value: 'sol_lending_apy', label: 'SOL Lending APY' }];
const VENUES = ['Idle', 'Kamino USDC', 'Kamino SOL', 'Jupiter JLP', 'JLP Multiply'];
interface RuleForm { sig: string; op: 'gt' | 'lt'; thresh: string; allocs: string[] }
export default function CreateFundPage() {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [fee, setFee] = useState('5');
  const [rules, setRules] = useState<RuleForm[]>([{ sig: 'sol_momentum', op: 'lt', thresh: '-5', allocs: ['5','75','0','15','5'] }]);
  const addRule = () => { if (rules.length < 3) setRules([...rules, { sig: 'usdc_lending_apy', op: 'gt', thresh: '12', allocs: ['0','60','10','20','10'] }]); };
  const updateRule = (i: number, f: string, v: any) => { const u = [...rules]; (u[i] as any)[f] = v; setRules(u); };
  return (<div className="max-w-3xl mx-auto px-6 py-12">
    <div className="mb-10"><h1 className="font-display text-5xl italic mb-3">Create Strategy Vault</h1>
      <p className="text-spectra-text-dim">Deploy across Kamino Lending, Jupiter JLP, and more.</p></div>
    <div className="flex items-center gap-2 mb-10">{[1,2,3,4].map(s => (
      <div key={s} className="flex items-center gap-2 flex-1">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium border transition-all ${s <= step ? 'bg-spectra-accent text-spectra-bg border-spectra-accent' : 'bg-spectra-surface text-spectra-text-muted border-spectra-border'}`}>{s}</div>
        {s < 4 && <div className={`flex-1 h-px ${s < step ? 'bg-spectra-accent' : 'bg-spectra-border'}`}/>}
      </div>))}</div>

    {step === 1 && <div className="glass-card p-8 animate-fade-in"><h2 className="font-display text-2xl italic mb-6">Fund Details</h2>
      <div className="space-y-5">
        <div><label className="text-sm text-spectra-text-dim mb-2 block">Fund Name</label>
          <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Alpha Sentinel" className="input-field text-lg"/></div>
        <div><label className="text-sm text-spectra-text-dim mb-2 block">Performance Fee ({fee}%)</label>
          <input type="range" min="0" max="20" value={fee} onChange={e => setFee(e.target.value)} className="w-full accent-spectra-accent"/>
          <div className="flex justify-between text-xs text-spectra-text-muted mt-1"><span>0%</span><span>20%</span></div></div>
      </div>
      <button onClick={() => setStep(2)} disabled={!name} className="btn-primary mt-8 w-full disabled:opacity-40 disabled:cursor-not-allowed">Next: Configure Signals →</button>
    </div>}

    {step === 2 && <div className="glass-card p-8 animate-fade-in"><h2 className="font-display text-2xl italic mb-2">Signal Rules</h2>
      <p className="text-sm text-spectra-text-dim mb-6">Define conditions that trigger rebalancing across real venues.</p>
      <div className="space-y-5">{rules.map((r, i) => (
        <div key={i} className="p-5 rounded-xl bg-spectra-bg border border-spectra-border relative">
          {rules.length > 1 && <button onClick={() => setRules(rules.filter((_, j) => j !== i))} className="absolute top-3 right-3 text-xs text-spectra-text-muted hover:text-spectra-danger">✕</button>}
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div><label className="text-[10px] text-spectra-text-muted uppercase tracking-wider mb-1 block">Signal</label>
              <select value={r.sig} onChange={e => updateRule(i, 'sig', e.target.value)} className="input-field text-xs">
                {SIGNALS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
            <div><label className="text-[10px] text-spectra-text-muted uppercase tracking-wider mb-1 block">Condition</label>
              <select value={r.op} onChange={e => updateRule(i, 'op', e.target.value)} className="input-field text-xs">
                <option value="gt">Greater than</option><option value="lt">Less than</option></select></div>
            <div><label className="text-[10px] text-spectra-text-muted uppercase tracking-wider mb-1 block">Threshold (%)</label>
              <input type="text" value={r.thresh} onChange={e => updateRule(i, 'thresh', e.target.value)} className="input-field text-xs"/></div>
          </div>
          <label className="text-[10px] text-spectra-text-muted uppercase tracking-wider mb-2 block">Target Allocation (must total 100%)</label>
          <div className="grid grid-cols-5 gap-2">{VENUES.map((v, vi) => (
            <div key={vi}><span className="text-[9px] text-spectra-text-muted block mb-1">{v}</span>
              <div className="relative"><input type="text" value={r.allocs[vi]} onChange={e => { const a = [...r.allocs]; a[vi] = e.target.value; updateRule(i, 'allocs', a); }} className="input-field text-xs pr-5"/>
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-spectra-text-muted">%</span></div></div>))}</div>
          <div className="mt-3 p-3 rounded-lg bg-spectra-surface text-xs text-spectra-text-dim font-mono">
            If {SIGNAL_LABELS[r.sig]} {r.op === 'gt' ? '>' : '<'} {r.thresh}% → [{r.allocs.join('% · ')}%]</div>
        </div>))}</div>
      {rules.length < 3 && <button onClick={addRule} className="btn-secondary w-full mt-4 text-sm">+ Add Signal Rule</button>}
      <div className="flex gap-3 mt-8"><button onClick={() => setStep(1)} className="btn-secondary flex-1">← Back</button>
        <button onClick={() => setStep(3)} className="btn-primary flex-1">Next: Review →</button></div>
    </div>}

    {step === 3 && <div className="glass-card p-8 animate-fade-in"><h2 className="font-display text-2xl italic mb-6">Review Strategy</h2>
      <div className="space-y-4 mb-8">
        <div className="flex justify-between py-3 border-b border-spectra-border"><span className="text-spectra-text-dim">Fund Name</span><span className="font-medium">{name}</span></div>
        <div className="flex justify-between py-3 border-b border-spectra-border"><span className="text-spectra-text-dim">Performance Fee</span><span className="font-medium">{fee}%</span></div>
        <div className="flex justify-between py-3 border-b border-spectra-border"><span className="text-spectra-text-dim">Signal Rules</span><span className="font-medium">{rules.length}</span></div>
        {rules.map((r, i) => <div key={i} className="p-4 rounded-xl bg-spectra-bg border border-spectra-border">
          <p className="text-sm text-spectra-text-dim font-mono">Rule {i+1}: If {SIGNAL_LABELS[r.sig]} {r.op === 'gt' ? '>' : '<'} {r.thresh}%</p>
          <p className="text-xs text-spectra-accent font-mono mt-1">→ [{r.allocs.map((a,j) => `${VENUES[j]}: ${a}%`).filter((_,j) => Number(r.allocs[j]) > 0).join(' | ')}]</p>
        </div>)}
      </div>
      <div className="flex gap-3"><button onClick={() => setStep(2)} className="btn-secondary flex-1">← Back</button>
        <button onClick={() => setStep(4)} className="btn-primary flex-1">Deploy to Devnet →</button></div>
    </div>}

    {step === 4 && <div className="glass-card p-8 text-center animate-fade-in">
      <div className="w-16 h-16 rounded-full bg-spectra-accent/20 flex items-center justify-center mx-auto mb-6">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#00E5A0" strokeWidth="2"><path d="M20 6L9 17l-5-5"/></svg></div>
      <h2 className="font-display text-3xl italic mb-3">Strategy Deployed!</h2>
      <p className="text-spectra-text-dim mb-2"><span className="font-medium text-spectra-text">{name}</span> is live on Solana devnet.</p>
      <p className="text-xs text-spectra-text-muted font-mono mb-8">Fund PDA: SPCTRa...{Math.random().toString(36).slice(2, 8)}</p>
      <div className="flex gap-3 justify-center">
        <button onClick={() => window.location.href = '/dashboard'} className="btn-primary">Go to Dashboard</button>
        <button onClick={() => window.location.href = '/marketplace'} className="btn-secondary">View Marketplace</button></div>
    </div>}
  </div>);
}
