'use client';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useState, useEffect, useCallback } from 'react';
import { LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js';

export interface TokenBalance {
  mint: string;
  symbol: string;
  name: string;
  balance: number;
  decimals: number;
  uiAmount: number;
  usdValue: number;
  icon: string;
  color: string;
}

export interface PortfolioData {
  solBalance: number;
  solUsdPrice: number;
  solUsdValue: number;
  tokens: TokenBalance[];
  totalUsdValue: number;
  isLoading: boolean;
  error: string | null;
  lastUpdated: number | null;
}

// Known SPL tokens on devnet for display
const KNOWN_TOKENS: Record<string, { symbol: string; name: string; icon: string; color: string; priceUsd: number }> = {
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v': { symbol: 'USDC', name: 'USD Coin', icon: 'U', color: '#2775CA', priceUsd: 1.0 },
  'So11111111111111111111111111111111111111112': { symbol: 'wSOL', name: 'Wrapped SOL', icon: 'S', color: '#9945FF', priceUsd: 145.0 },
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB': { symbol: 'USDT', name: 'Tether USD', icon: 'T', color: '#26A17B', priceUsd: 1.0 },
  '7dHbWXmci3dT8UFYWYZweBLXgycu7Y3iL6trKn1Y7ARj': { symbol: 'stSOL', name: 'Lido Staked SOL', icon: 'L', color: '#00A3FF', priceUsd: 150.0 },
  'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So': { symbol: 'mSOL', name: 'Marinade SOL', icon: 'M', color: '#C5A2E0', priceUsd: 152.0 },
  'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn': { symbol: 'JitoSOL', name: 'Jito SOL', icon: 'J', color: '#8EDE64', priceUsd: 155.0 },
  'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263': { symbol: 'BONK', name: 'Bonk', icon: 'B', color: '#F2A33B', priceUsd: 0.000025 },
  '27G8MtK7VtTcCHkpASjSDdkWWYfoqT6ggEuKidVJidD4': { symbol: 'JLP', name: 'Jupiter LP', icon: 'J', color: '#FFB547', priceUsd: 3.2 },
};

const SOL_USD_ESTIMATE = 145.0; // Fallback; real apps use Pyth

export function useWalletPortfolio(): PortfolioData & { refresh: () => void } {
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();
  const [data, setData] = useState<PortfolioData>({
    solBalance: 0, solUsdPrice: SOL_USD_ESTIMATE, solUsdValue: 0,
    tokens: [], totalUsdValue: 0, isLoading: false, error: null, lastUpdated: null,
  });

  const fetchPortfolio = useCallback(async () => {
    if (!publicKey || !connected) {
      setData(prev => ({ ...prev, solBalance: 0, solUsdValue: 0, tokens: [], totalUsdValue: 0, isLoading: false }));
      return;
    }
    setData(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      // Fetch SOL balance
      const solLamports = await connection.getBalance(publicKey);
      const solBalance = solLamports / LAMPORTS_PER_SOL;
      const solUsdValue = solBalance * SOL_USD_ESTIMATE;

      // Fetch SPL token accounts
      const tokenAccounts = await connection.getParsedTokenAccountsByOwner(publicKey, {
        programId: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
      });

      const tokens: TokenBalance[] = tokenAccounts.value
        .map(({ account }) => {
          const info = account.data.parsed.info;
          const mint = info.mint as string;
          const uiAmount = info.tokenAmount.uiAmount as number;
          const decimals = info.tokenAmount.decimals as number;
          const balance = info.tokenAmount.amount as number;

          if (uiAmount === 0) return null;

          const known = KNOWN_TOKENS[mint];
          const priceUsd = known?.priceUsd ?? 0;

          return {
            mint,
            symbol: known?.symbol ?? `${mint.slice(0, 4)}...`,
            name: known?.name ?? 'Unknown Token',
            balance: Number(balance),
            decimals,
            uiAmount,
            usdValue: uiAmount * priceUsd,
            icon: known?.icon ?? '?',
            color: known?.color ?? '#5A5A70',
          } satisfies TokenBalance;
        })
        .filter((t): t is TokenBalance => t !== null)
        .sort((a, b) => b.usdValue - a.usdValue);

      const totalUsdValue = solUsdValue + tokens.reduce((s, t) => s + t.usdValue, 0);

      setData({
        solBalance, solUsdPrice: SOL_USD_ESTIMATE, solUsdValue,
        tokens, totalUsdValue, isLoading: false, error: null, lastUpdated: Date.now(),
      });
    } catch (err) {
      setData(prev => ({
        ...prev, isLoading: false,
        error: err instanceof Error ? err.message : 'Failed to fetch portfolio',
      }));
    }
  }, [publicKey, connected, connection]);

  useEffect(() => { fetchPortfolio(); }, [fetchPortfolio]);

  // Auto-refresh every 30s
  useEffect(() => {
    if (!connected) return;
    const interval = setInterval(fetchPortfolio, 30000);
    return () => clearInterval(interval);
  }, [connected, fetchPortfolio]);

  return { ...data, refresh: fetchPortfolio };
}
