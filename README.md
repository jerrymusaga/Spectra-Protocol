# Spectra Protocol

**Verifiable Strategy Vaults with Fork Marketplace on Solana**

Built for Solana Frontier Hackathon 2026 (April 6 – May 11).

## Quick Start

### Frontend (runs immediately with mock data)
```bash
cd frontend && npm install && npm run dev
# → http://localhost:3000
```

### Anchor Program
```bash
anchor build && anchor deploy
# Update program ID in Anchor.toml, lib.rs, agent/.env
```

### Agent
```bash
cd agent && npm install && cp .env.example .env
# Edit .env, fund agent wallet, then:
npm run dev
```

## Architecture

- **Anchor Program**: 8 instructions — initialize_fund, deposit, withdraw, authorize_deployment, return_from_deployment, log_receipt, publish_fund, fork_fund
- **Agent**: Real Kamino klend-sdk + Jupiter API + Pyth SOL/USD integration
- **Frontend**: Next.js 14, Tailwind, custom design system

## Venues (Real Integrations)

| Venue | APY | SDK |
|-------|-----|-----|
| Kamino USDC Lending | 6-20%+ | @kamino-finance/klend-sdk |
| Kamino SOL Lending | 3-8% | @kamino-finance/klend-sdk |
| Jupiter JLP | 10-20% | Jupiter v6 API |
| JLP Multiply | 20-35% | klend-sdk (leverage) |

## Signal Types

| Signal | Source |
|--------|--------|
| SOL 24h Momentum | Pyth SOL/USD |
| USDC Lending APY | Kamino reserve |
| JLP APY | Jupiter |
| SOL Lending APY | Kamino reserve |

## Trust Model

Agent wallet (dedicated keypair) is registered as `fund.agent_authority`. Spectra program controls deployment limits via `authorize_deployment` with guardrails: max per tx, max outstanding, cooldown period. Every action logged as immutable Receipt PDA + cNFT.
