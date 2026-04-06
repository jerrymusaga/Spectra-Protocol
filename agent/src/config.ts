import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import * as fs from 'fs';
import * as dotenv from 'dotenv';
dotenv.config();

export const CONFIG = {
  rpcUrl: process.env.RPC_URL || 'https://api.devnet.solana.com',
  programId: new PublicKey(process.env.PROGRAM_ID || 'SPCTRAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'),
  evalIntervalMs: parseInt(process.env.EVAL_INTERVAL_MS || '60000'),
  // Pyth SOL/USD feed ID
  pythSolFeedId: '0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d',
  // Kamino main market
  kaminoMainMarket: '7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF',
  // Token mints
  usdcMint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  solMint: 'So11111111111111111111111111111111111111112',
  jlpMint: '27G8MtK7VtTcCHkpASjSDdkWWYfoqT6ggEuKidVJidD4',
};

export function loadAgentKeypair(): Keypair {
  const path = process.env.AGENT_KEYPAIR_PATH || './agent-keypair.json';
  if (!fs.existsSync(path)) {
    const kp = Keypair.generate();
    fs.writeFileSync(path, JSON.stringify(Array.from(kp.secretKey)));
    console.log(`Generated agent keypair: ${kp.publicKey.toBase58()}`);
    return kp;
  }
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(path, 'utf-8'))));
}

export function createConnection(): Connection {
  return new Connection(CONFIG.rpcUrl, 'confirmed');
}
