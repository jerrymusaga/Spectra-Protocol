use anchor_lang::prelude::*;
use anchor_spl::token::{Mint, Token, TokenAccount};
use anchor_spl::associated_token::AssociatedToken;
use crate::state::*;
use crate::errors::SpectraError;
use crate::events::FundCreated;

#[derive(Accounts)]
#[instruction(fund_id: u64)]
pub struct InitializeFund<'info> {
    #[account(mut)] pub creator: Signer<'info>,
    #[account(init, payer = creator, space = Fund::LEN,
        seeds = [b"fund", creator.key().as_ref(), &fund_id.to_le_bytes()], bump)]
    pub fund: Account<'info, Fund>,
    pub usdc_mint: Account<'info, Mint>,
    #[account(init, payer = creator, associated_token::mint = usdc_mint, associated_token::authority = fund)]
    pub vault: Account<'info, TokenAccount>,
    #[account(init, payer = creator, mint::decimals = 6, mint::authority = fund,
        seeds = [b"shares", fund.key().as_ref()], bump)]
    pub share_mint: Account<'info, Mint>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

pub fn handler(ctx: Context<InitializeFund>, fund_id: u64, name: [u8; 32],
    signal_rules: [SignalRule; 3], active_rules: u8, agent_authority: Pubkey,
    performance_fee_bps: u16, max_single_deployment: u64, deployment_cooldown: i64,
) -> Result<()> {
    require!(active_rules >= 1 && active_rules <= 3, SpectraError::InvalidRuleCount);
    require!(performance_fee_bps <= 2000, SpectraError::ExcessivePerformanceFee);
    require!(name[0] != 0, SpectraError::EmptyFundName);
    for i in 0..(active_rules as usize) {
        let sum: u32 = signal_rules[i].target_allocations.iter().map(|a| *a as u32).sum();
        require!(sum == 10000, SpectraError::InvalidAllocationSum);
    }
    let clock = Clock::get()?;
    let fund = &mut ctx.accounts.fund;
    fund.creator = ctx.accounts.creator.key();
    fund.fund_id = fund_id;
    fund.name = name;
    fund.vault_bump = ctx.bumps.fund;
    fund.share_mint = ctx.accounts.share_mint.key();
    fund.usdc_mint = ctx.accounts.usdc_mint.key();
    fund.total_deposited = 0; fund.total_shares = 0;
    fund.agent_authority = agent_authority;
    fund.last_rebalance_ts = 0; fund.rebalance_count = 0;
    fund.deployed_to_agent = 0; fund.last_deployment_ts = 0;
    fund.max_single_deployment = max_single_deployment;
    fund.deployment_cooldown = deployment_cooldown;
    fund.signal_rules = signal_rules; fund.active_rules = active_rules;
    fund.venue_allocations = [VenueAllocation::default(); 5];
    fund.venue_allocations[0].venue_type = 0;
    fund.venue_allocations[0].allocation_bps = 10000;
    fund.is_published = false; fund.performance_fee_bps = performance_fee_bps;
    fund.fork_count = 0; fund.forked_from = Pubkey::default();
    fund.tier = 0; fund.created_at = clock.unix_timestamp;
    fund.receipt_count = 0; fund.merkle_tree = Pubkey::default();
    fund.bump = ctx.bumps.fund;
    emit!(FundCreated { fund: fund.key(), creator: fund.creator, fund_id, timestamp: clock.unix_timestamp });
    Ok(())
}
