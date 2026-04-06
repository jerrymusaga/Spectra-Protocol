# Spectra Protocol

**Verifiable Strategy Vaults with Fork Marketplace on Solana**

> Every rebalance decision logged on-chain as an immutable receipt. Browse proven strategies. Fork the ones you trust. Track records that can't be faked.


---

## Architecture

```
spectra-protocol/
├── programs/spectra/     # Anchor program (Rust)
│   └── src/
│       ├── instructions/ # initialize_fund, deposit, withdraw, rebalance, publish, fork
│       ├── state/        # Fund, Position, Receipt, Listing accounts
│       ├── events.rs     # On-chain events for indexing
│       └── errors.rs     # Custom error codes
├── agent/                # Off-chain execution engine (TypeScript)
│   └── src/
│       ├── index.ts      # Main agent loop
│       ├── config.ts     # Configuration
│       └── signals/      # Signal evaluation (Pyth BTC, lending rates)
├── frontend/             # Next.js 14 web app
│   └── src/
│       ├── app/          # Pages (home, marketplace, fund detail, create, dashboard)
│       ├── components/   # UI components
│       └── lib/          # Utilities and mock data
└── tests/                # Anchor integration tests
```

## Quick Start

### Prerequisites

- Rust & Cargo
- Solana CLI (v1.18+)
- Anchor CLI (v0.31.1)
- Node.js (v18+)
- Yarn or npm

### 1. Build the Anchor Program

```bash
# From project root
anchor build

# Deploy to devnet
solana config set --url devnet
anchor deploy
```

After deploying, update the program ID in:
- `Anchor.toml`
- `programs/spectra/src/lib.rs` (the `declare_id!` macro)
- `agent/.env`

### 2. Run the Frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:3000
```

### 3. Run the Agent

```bash
cd agent
npm install

# Create .env from example
cp .env.example .env
# Edit .env with your program ID and RPC URL

# Fund the agent wallet
solana airdrop 2 $(solana-keygen pubkey agent-keypair.json) --url devnet

# Start the agent
npm run dev
```

## How It Works

### Core Flow

1. **Creator** defines a strategy vault with signal rules (e.g., "If BTC drops >5% in 24h → shift to 80% lending")
2. **Agent** monitors signals via Pyth oracle and evaluates rules every 60 seconds
3. When a signal fires, the agent calls `rebalance` on-chain, which:
   - Updates venue allocations
   - Creates an immutable **Receipt PDA** with full context (signal value, allocation change, NAV snapshot)
   - Emits a `RebalanceExecuted` event
4. **Creator publishes** their fund to the marketplace with a fork fee + performance fee
5. **Forkers** browse verified track records (derived from receipts), fork strategies they trust, and deposit USDC
6. When the creator's signal fires again, all forked funds are automatically synced

### On-Chain Accounts

| Account | Seeds | Purpose |
|---------|-------|---------|
| Fund | `[b"fund", creator, fund_id]` | Core strategy vault state |
| Vault | ATA of Fund PDA | Holds deposited USDC |
| ShareMint | `[b"shares", fund]` | SPL mint for proportional shares |
| Position | `[b"position", fund, depositor]` | Per-depositor tracking |
| Receipt | `[b"receipt", fund, receipt_id]` | Immutable proof of agent action |
| Listing | `[b"listing", fund]` | Marketplace entry |
| MerkleTree | External (Bubblegum) | cNFT receipt tree per fund |

### Compressed NFT (cNFT) Receipt System

Every rebalance creates TWO forms of proof:

1. **Receipt PDA** — On-chain account queryable by any program or indexer
2. **Compressed NFT** — Portable, collectible proof minted via Bubblegum

The cNFT approach uses Solana's state compression (~$0.0001 per mint vs ~$0.02 for regular NFTs). Each fund gets a merkle tree (max_depth=14, supporting 16,384 receipts). The Fund PDA acts as tree delegate so the program mints without human signatures.

cNFT metadata includes:
- Signal that triggered the rebalance
- Previous and new allocation percentages
- Fund NAV and share price at time of action
- Timestamp

This makes every agent decision a **portable credential** — verifiable on any NFT marketplace, wallet, or protocol. The collection of receipt NFTs IS the strategy's track record.

### Leaderboard & Alpha Computation

The leaderboard ranks strategies using metrics computed exclusively from on-chain receipt data:

| Metric | Weight | Description |
|--------|--------|-------------|
| Alpha | 30% | Fund APY minus 5.2% passive Kamino USDC lending baseline |
| Sharpe Ratio | 25% | Risk-adjusted return from daily NAV changes |
| Max Drawdown | 15% | Worst peak-to-trough decline |
| Win Rate | 15% | Percentage of rebalances that improved NAV |
| Consistency | 15% | Inverse of return volatility, normalized 0-100 |

The composite score creates a single ranking that rewards strategies with high risk-adjusted returns and penalizes those with excessive volatility or drawdowns. All inputs are derived from immutable receipt data — nothing is self-reported.

### Signal Types

| Signal | Source | Example |
|--------|--------|---------|
| BTC 24h Momentum | Pyth BTC/USD feed | "If BTC drops >5% → defensive allocation" |
| Lending Rate APY | Kamino reserve data | "If lending rate >8% → maximize lending" |
| Pool Utilization | Venue pool depth | "If pool >80% full → rebalance" |

### Tier System

Strategies earn trust tiers based on on-chain provable metrics:

| Tier | Requirements |
|------|-------------|
| Unverified | Default for new strategies |
| Proven | ≥7 days old, ≥3 forks |
| Battle-Tested | ≥30 days old, ≥10 forks |
| Elite | ≥90 days old, ≥25 forks, positive alpha |

### Revenue Model

- **Fork Fee**: Fixed fee (e.g., 1 USDC equivalent in SOL) paid to creator on fork
- **Performance Fee**: 3-20% of yield earned by forkers, paid to creator

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contract | Anchor (Rust) on Solana |
| Oracle | Pyth Network (pull model) |
| Yield Venue | Kamino Lending (CPI) + Mock Venues |
| Agent | TypeScript, @solana/web3.js, @coral-xyz/anchor |
| Frontend | Next.js 14, Tailwind CSS, Recharts |
| Wallet | @solana/wallet-adapter |

## Development Notes

### Mock Venues

The protocol includes mock yield venues that simulate deposits and yield accrual on-chain. For the demo:
- **Mock Venue A** ("Stable Yield Vault"): Simulates ~6% APY
- **Mock Venue B** ("High Vol Pool"): Simulates ~18% APY with higher variance

Pre-fund mock vault PDAs with extra USDC before demo to simulate yield.

### Kamino Integration

Real Kamino Lending CPI is scaffolded using the `kamino-lending` crate. The CPI requires ~11 accounts for `DepositReserveLiquidity`. Devnet Kamino addresses should be hardcoded for demo stability.

### Frontend Mock Data

The frontend currently uses mock data in `src/lib/mock-data.ts`. To connect to real on-chain data:
1. Generate the IDL with `anchor build`
2. Use `@coral-xyz/anchor` to create a program client
3. Replace mock data calls with `program.account.fund.all()`, etc.
4. Subscribe to events via `program.addEventListener` for the live receipt feed

## License

MIT
