'use client';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useState, useCallback } from 'react';
import { Transaction, VersionedTransaction, LAMPORTS_PER_SOL } from '@solana/web3.js';

export interface SimulationResult {
  success: boolean;
  balanceChanges: {
    account: string;
    preSol: number;
    postSol: number;
    changeSol: number;
  }[];
  estimatedFee: number;
  computeUnits: number;
  logs: string[];
  error: string | null;
  warnings: string[];
}

export function useTransactionSimulator() {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const [simulation, setSimulation] = useState<SimulationResult | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const simulate = useCallback(async (transaction: Transaction | VersionedTransaction): Promise<SimulationResult> => {
    if (!publicKey) {
      const errResult: SimulationResult = {
        success: false, balanceChanges: [], estimatedFee: 0,
        computeUnits: 0, logs: [], error: 'Wallet not connected', warnings: [],
      };
      setSimulation(errResult);
      return errResult;
    }

    setIsSimulating(true);
    try {
      let result;
      const warnings: string[] = [];

      if (transaction instanceof VersionedTransaction) {
        result = await connection.simulateTransaction(transaction, { commitment: 'confirmed' });
      } else {
        // For legacy transactions, set recent blockhash and fee payer
        if (!transaction.recentBlockhash) {
          const { blockhash } = await connection.getLatestBlockhash();
          transaction.recentBlockhash = blockhash;
        }
        if (!transaction.feePayer) {
          transaction.feePayer = publicKey;
        }
        result = await connection.simulateTransaction(transaction);
      }

      const simValue = result.value;
      const success = simValue.err === null;
      const logs = simValue.logs || [];

      // Parse balance changes from accounts
      const balanceChanges: SimulationResult['balanceChanges'] = [];
      if (simValue.accounts) {
        simValue.accounts.forEach((acct, i) => {
          if (acct) {
            balanceChanges.push({
              account: `Account #${i}`,
              preSol: 0,
              postSol: acct.lamports / LAMPORTS_PER_SOL,
              changeSol: 0,
            });
          }
        });
      }

      // Estimate fee
      const estimatedFee = 5000 / LAMPORTS_PER_SOL; // Base fee
      const computeUnits = simValue.unitsConsumed || 200_000;

      // Generate warnings
      if (computeUnits > 400_000) {
        warnings.push('High compute usage — transaction may be slow');
      }
      if (!success) {
        const errMsg = typeof simValue.err === 'string' ? simValue.err : JSON.stringify(simValue.err);
        warnings.push(`Simulation failed: ${errMsg}`);
      }

      // Check for large SOL outflows
      const totalOutflow = balanceChanges.reduce((s, c) => c.changeSol < 0 ? s + Math.abs(c.changeSol) : s, 0);
      if (totalOutflow > 1) {
        warnings.push(`Large outflow detected: ${totalOutflow.toFixed(4)} SOL`);
      }

      const simResult: SimulationResult = {
        success, balanceChanges, estimatedFee, computeUnits, logs,
        error: success ? null : (typeof simValue.err === 'string' ? simValue.err : JSON.stringify(simValue.err)),
        warnings,
      };

      setSimulation(simResult);
      setIsSimulating(false);
      return simResult;
    } catch (err) {
      const errResult: SimulationResult = {
        success: false, balanceChanges: [], estimatedFee: 0, computeUnits: 0, logs: [],
        error: err instanceof Error ? err.message : 'Simulation failed', warnings: [],
      };
      setSimulation(errResult);
      setIsSimulating(false);
      return errResult;
    }
  }, [connection, publicKey]);

  const reset = useCallback(() => {
    setSimulation(null);
    setIsSimulating(false);
  }, []);

  return { simulation, isSimulating, simulate, reset };
}
