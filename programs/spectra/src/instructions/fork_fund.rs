use anchor_lang::prelude::*;
use anchor_spl::token::{Mint, Token, TokenAccount};
use anchor_spl::associated_token::AssociatedToken;

use crate::state::*;
use crate::errors::SpectraError;
use crate::events::FundForked;

#[derive(Accounts)]
#[instruction(fork_fund_id: u64)]
pub struct ForkFund<'info> {
    #[account(mut)]
    pub forker: Signer<'info>,

    /// The source fund being forked
    #[account(
        constraint = source_fund.is_published @ SpectraError::FundNotPublished,
        constraint = source_fund.creator != forker.key() @ SpectraError::CannotForkOwnFund,
    )]
    pub source_fund: Account<'info, Fund>,

    #[account(
        seeds = [b"listing", source_fund.key().as_ref()],
        bump = listing.bump,
    )]
    pub listing: Account<'info, Listing>,

    /// Creator receives fork fee
    /// CHECK: validated via listing.creator
    #[account(
        mut,
        constraint = creator_wallet.key() == listing.creator,
    )]
    pub creator_wallet: AccountInfo<'info>,

    /// New fund PDA for the forker
    #[account(
        init,
        payer = forker,
        space = Fund::LEN,
        seeds = [b"fund", forker.key().as_ref(), &fork_fund_id.to_le_bytes()],
        bump,
    )]
    pub forked_fund: Account<'info, Fund>,

    pub usdc_mint: Account<'info, Mint>,

    #[account(
        init,
        payer = forker,
        associated_token::mint = usdc_mint,
        associated_token::authority = forked_fund,
    )]
    pub forked_vault: Account<'info, TokenAccount>,

    #[account(
        init,
        payer = forker,
        mint::decimals = 6,
        mint::authority = forked_fund,
        seeds = [b"shares", forked_fund.key().as_ref()],
        bump,
    )]
    pub forked_share_mint: Account<'info, Mint>,

    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

pub fn handler(ctx: Context<ForkFund>, fork_fund_id: u64) -> Result<()> {
    let clock = Clock::get()?;
    let source = &ctx.accounts.source_fund;
    let listing = &ctx.accounts.listing;

    // Pay fork fee via SOL transfer
    if listing.fork_fee_lamports > 0 {
        let ix = anchor_lang::solana_program::system_instruction::transfer(
            &ctx.accounts.forker.key(),
            &ctx.accounts.creator_wallet.key(),
            listing.fork_fee_lamports,
        );
        anchor_lang::solana_program::program::invoke(
            &ix,
            &[
                ctx.accounts.forker.to_account_info(),
                ctx.accounts.creator_wallet.to_account_info(),
                ctx.accounts.system_program.to_account_info(),
            ],
        )?;
    }

    // Copy strategy from source to fork
    let forked = &mut ctx.accounts.forked_fund;
    forked.creator = ctx.accounts.forker.key();
    forked.fund_id = fork_fund_id;
    forked.name = source.name; // inherits name
    forked.vault_bump = ctx.bumps.forked_fund;
    forked.share_mint = ctx.accounts.forked_share_mint.key();
    forked.usdc_mint = ctx.accounts.usdc_mint.key();
    forked.total_deposited = 0;
    forked.total_shares = 0;
    forked.agent_authority = source.agent_authority; // same agent manages forks
    forked.last_rebalance_ts = 0;
    forked.rebalance_count = 0;
    forked.signal_rules = source.signal_rules;       // copy strategy
    forked.active_rules = source.active_rules;
    forked.venue_allocations = [VenueAllocation::default(); 3];
    forked.venue_allocations[0].allocation_bps = 10000;
    forked.is_published = false;
    forked.performance_fee_bps = source.performance_fee_bps;
    forked.fork_count = 0;
    forked.forked_from = ctx.accounts.source_fund.key();
    forked.tier = 0;
    forked.created_at = clock.unix_timestamp;
    forked.receipt_count = 0;
    forked.merkle_tree = Pubkey::default();
    forked.bump = ctx.bumps.forked_fund;

    emit!(FundForked {
        source_fund: ctx.accounts.source_fund.key(),
        forked_fund: forked.key(),
        forker: ctx.accounts.forker.key(),
        fork_fee_paid: listing.fork_fee_lamports,
        deposit_amount: 0,
        timestamp: clock.unix_timestamp,
    });

    Ok(())
}
