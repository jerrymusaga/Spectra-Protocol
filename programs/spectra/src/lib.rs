use anchor_lang::prelude::*;
pub mod instructions; pub mod state; pub mod errors; pub mod events;
use instructions::*; use state::*;
declare_id!("SPCTRAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx");
#[program]
pub mod spectra {
    use super::*;
    pub fn initialize_fund(ctx: Context<InitializeFund>, fund_id: u64, name: [u8; 32],
        signal_rules: [SignalRule; 3], active_rules: u8, agent_authority: Pubkey,
        performance_fee_bps: u16, max_single_deployment: u64, deployment_cooldown: i64) -> Result<()> {
        instructions::initialize_fund::handler(ctx, fund_id, name, signal_rules, active_rules,
            agent_authority, performance_fee_bps, max_single_deployment, deployment_cooldown)
    }
    pub fn deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> { instructions::deposit::handler(ctx, amount) }
    pub fn withdraw(ctx: Context<Withdraw>, shares_to_burn: u64) -> Result<()> { instructions::withdraw::handler(ctx, shares_to_burn) }
    pub fn authorize_deployment(ctx: Context<AuthorizeDeployment>, amount: u64, venue_hint: u8) -> Result<()> {
        instructions::authorize_deployment::handler(ctx, amount, venue_hint)
    }
    pub fn return_from_deployment(ctx: Context<ReturnFromDeployment>, amount: u64) -> Result<()> {
        instructions::return_from_deployment::handler(ctx, amount)
    }
    pub fn log_receipt(ctx: Context<LogReceipt>, new_allocations: [u16; 5], signal_type: u8,
        signal_value_bps: i64, amounts_moved: [u64; 5], fund_nav: u64,
        venues_touched: [u8; 5], swap_rates: [u64; 2]) -> Result<()> {
        instructions::log_receipt::handler(ctx, new_allocations, signal_type, signal_value_bps,
            amounts_moved, fund_nav, venues_touched, swap_rates)
    }
    pub fn publish_fund(ctx: Context<PublishFund>, description: [u8; 128], fork_fee_lamports: u64) -> Result<()> {
        instructions::publish_fund::handler(ctx, description, fork_fee_lamports)
    }
    pub fn fork_fund(ctx: Context<ForkFund>, fork_fund_id: u64) -> Result<()> { instructions::fork_fund::handler(ctx, fork_fund_id) }
}
