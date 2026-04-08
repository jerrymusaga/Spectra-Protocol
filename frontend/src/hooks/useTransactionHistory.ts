'use client';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useState, useEffect, useCallback } from 'react';
import { ParsedTransactionWithMeta, LAMPORTS_PER_SOL } from '@solana/web3.js';

export interface ParsedTx {
  signature: string;
  timestamp: number;
  slot: number;
  status: 'success' | 'failed';
  fee: number;
  type: 'transfer' | 'swap' | 'defi' | 'nft' | 'program' | 'unknown';
  label: string;
  description: string;
  solChange: number;
  programs: string[];
  explorerUrl: string;
  solflareUrl: string;
}

const KNOWN_PROGRAMS: Record<string, { name: string; type: ParsedTx['type'] }> = {
  '11111111111111111111111111111111': { name: 'System Program', type: 'transfer' },
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA': { name: 'Token Program', type: 'transfer' },
  'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4': { name: 'Jupiter', type: 'swap' },
  'KLend2g3cP87ber41GJZPt4zPVaqaKGe3K9sBU1relo': { name: 'Kamino Lending', type: 'defi' },
  'BGUMAp9Gq7iTEuizy4pqaxsTyUCBK68MDfK752saRPUY': { name: 'Bubblegum (cNFT)', type: 'nft' },
  'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL': { name: 'ATA Program', type: 'transfer' },
  'ComputeBudget111111111111111111111111111111': { name: 'Compute Budget', type: 'program' },
  'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr': { name: 'Memo', type: 'program' },
};

function classifyTransaction(tx: ParsedTransactionWithMeta, _walletAddress: string): Partial<ParsedTx> {
  const programs = (tx.transaction.message.accountKeys || [])
    .map(k => k.pubkey.toBase58())
    .filter(k => KNOWN_PROGRAMS[k]);

  const knownProgs = programs.map(p => KNOWN_PROGRAMS[p]);

  // Classify by program interaction priority
  if (knownProgs.some(p => p?.name === 'Jupiter')) {
    return { type: 'swap', label: 'Jupiter Swap', description: 'Token swap via Jupiter aggregator' };
  }
  if (knownProgs.some(p => p?.name === 'Kamino Lending')) {
    return { type: 'defi', label: 'Kamino Lending', description: 'Kamino lending pool interaction' };
  }
  if (knownProgs.some(p => p?.name === 'Bubblegum (cNFT)')) {
    return { type: 'nft', label: 'cNFT Mint', description: 'Compressed NFT minted (Spectra receipt)' };
  }
  if (knownProgs.some(p => p?.type === 'transfer')) {
    return { type: 'transfer', label: 'Transfer', description: 'SOL or token transfer' };
  }
  return { type: 'unknown', label: 'Transaction', description: 'On-chain interaction' };
}

export function useTransactionHistory(limit = 20) {
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();
  const [transactions, setTransactions] = useState<ParsedTx[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    if (!publicKey || !connected) { setTransactions([]); return; }
    setIsLoading(true);
    setError(null);

    try {
      const signatures = await connection.getSignaturesForAddress(publicKey, { limit });
      if (signatures.length === 0) { setTransactions([]); setIsLoading(false); return; }

      const txs = await connection.getParsedTransactions(
        signatures.map(s => s.signature),
        { maxSupportedTransactionVersion: 0 }
      );

      const walletAddr = publicKey.toBase58();
      const parsed: ParsedTx[] = signatures.map((sig, i) => {
        const tx = txs[i];
        const classification = tx ? classifyTransaction(tx, walletAddr) : {};

        // Calculate SOL balance change
        let solChange = 0;
        if (tx?.meta) {
          const accountIndex = tx.transaction.message.accountKeys.findIndex(
            k => k.pubkey.toBase58() === walletAddr
          );
          if (accountIndex >= 0) {
            const pre = tx.meta.preBalances[accountIndex] || 0;
            const post = tx.meta.postBalances[accountIndex] || 0;
            solChange = (post - pre) / LAMPORTS_PER_SOL;
          }
        }

        const programs = tx
          ? tx.transaction.message.accountKeys
              .map(k => k.pubkey.toBase58())
              .filter(k => KNOWN_PROGRAMS[k])
              .map(k => KNOWN_PROGRAMS[k].name)
          : [];

        return {
          signature: sig.signature,
          timestamp: sig.blockTime || 0,
          slot: sig.slot,
          status: sig.err ? 'failed' : 'success',
          fee: (tx?.meta?.fee || 0) / LAMPORTS_PER_SOL,
          type: classification.type || 'unknown',
          label: classification.label || 'Transaction',
          description: classification.description || '',
          solChange,
          programs: Array.from(new Set(programs)),
          explorerUrl: `https://solscan.io/tx/${sig.signature}?cluster=devnet`,
          solflareUrl: `https://solflare.com/tx/${sig.signature}?cluster=devnet`,
        };
      });

      setTransactions(parsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch history');
    } finally {
      setIsLoading(false);
    }
  }, [publicKey, connected, connection, limit]);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  return { transactions, isLoading, error, refresh: fetchHistory };
}
