'use client';
import { FC, ReactNode, useMemo, useCallback, useState } from 'react';
import { ConnectionProvider, WalletProvider as SolanaWalletProvider } from '@solana/wallet-adapter-react';
import { WalletError } from '@solana/wallet-adapter-base';
import { SolflareWalletAdapter } from '@solflare-wallet/wallet-adapter';

const DEVNET_RPC = 'https://api.devnet.solana.com';

export const WalletProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [walletError, setWalletError] = useState<string | null>(null);

  const wallets = useMemo(() => [
    new SolflareWalletAdapter(),
  ], []);

  const onError = useCallback((error: WalletError) => {
    setWalletError(error.message);
    console.error('[Spectra Wallet]', error);
    setTimeout(() => setWalletError(null), 5000);
  }, []);

  return (
    <ConnectionProvider endpoint={DEVNET_RPC} config={{ commitment: 'confirmed' }}>
      <SolanaWalletProvider wallets={wallets} onError={onError} autoConnect>
        {walletError && (
          <div className="fixed top-20 right-6 z-[100] bg-spectra-danger/10 border border-spectra-danger/30 text-spectra-danger text-sm px-4 py-3 rounded-xl backdrop-blur-xl animate-fade-in max-w-sm">
            {walletError}
          </div>
        )}
        {children}
      </SolanaWalletProvider>
    </ConnectionProvider>
  );
};
