import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import * as fs from 'fs';
import * as dotenv from 'dotenv';

dotenv.config();

export const CONFIG = {
  rpcUrl: process.env.RPC_URL || 'https://api.devnet.solana.com',
  programId: new PublicKey(process.env.PROGRAM_ID || 'SPCTRAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'),
  pythBtcFeedId: process.env.PYTH_BTC_FEED_ID || '0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43',
  evalIntervalMs: parseInt(process.env.EVAL_INTERVAL_MS || '60000'),
};

export function loadAgentKeypair(): Keypair {
  const keypairPath = process.env.AGENT_KEYPAIR_PATH || './agent-keypair.json';
  if (!fs.existsSync(keypairPath)) {
    console.log('No agent keypair found, generating new one...');
    const kp = Keypair.generate();
    fs.writeFileSync(keypairPath, JSON.stringify(Array.from(kp.secretKey)));
    console.log(`Agent public key: ${kp.publicKey.toBase58()}`);
    return kp;
  }
  const raw = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(Uint8Array.from(raw));
}

export function createConnection(): Connection {
  return new Connection(CONFIG.rpcUrl, 'confirmed');
}
