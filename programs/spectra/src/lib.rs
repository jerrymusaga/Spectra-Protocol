use anchor_lang::prelude::*;

pub mod instructions;
pub mod state;
pub mod errors;
pub mod events;

use instructions::*;
use state::*;

declare_id!("SPCTRAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx");

#[program]
pub mod spectra {
    use super::*;

    pub fn initialize_fund(
        ctx: Context<InitializeFund>,
        fund_id: u64,
        name: [u8; 32],
        signal_rules: [SignalRule; 3],
        active_rules: u8,
        agent_authority: Pubkey,
        performance_fee_bps: u16,
    ) -> Result<()> {
        instructions::initialize_fund::handler(ctx, fund_id, name, signal_rules, active_rules, agent_authority, performance_fee_bps)
    }

    pub fn deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
        instructions::deposit::handler(ctx, amount)
    }

    pub fn withdraw(ctx: Context<Withdraw>, shares_to_burn: u64) -> Result<()> {
        instructions::withdraw::handler(ctx, shares_to_burn)
    }

    pub fn rebalance(
        ctx: Context<Rebalance>,
        new_allocations: [u16; 3],
        signal_type: u8,
        signal_value_bps: i64,
        amounts_to_move: [u64; 3],
    ) -> Result<()> {
        instructions::rebalance::handler(ctx, new_allocations, signal_type, signal_value_bps, amounts_to_move)
    }

    pub fn rebalance_with_receipt(
        ctx: Context<RebalanceWithReceipt>,
        new_allocations: [u16; 3],
        signal_type: u8,
        signal_value_bps: i64,
        amounts_to_move: [u64; 3],
        mint_cnft: bool,
    ) -> Result<()> {
        instructions::rebalance_with_receipt::handler(ctx, new_allocations, signal_type, signal_value_bps, amounts_to_move, mint_cnft)
    }

    pub fn initialize_merkle_tree(ctx: Context<InitializeMerkleTree>) -> Result<()> {
        instructions::initialize_merkle_tree::handler(ctx)
    }

    pub fn publish_fund(
        ctx: Context<PublishFund>,
        description: [u8; 128],
        fork_fee_lamports: u64,
    ) -> Result<()> {
        instructions::publish_fund::handler(ctx, description, fork_fee_lamports)
    }

    pub fn fork_fund(ctx: Context<ForkFund>, fork_fund_id: u64) -> Result<()> {
        instructions::fork_fund::handler(ctx, fork_fund_id)
    }
}
