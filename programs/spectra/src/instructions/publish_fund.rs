use anchor_lang::prelude::*;

use crate::state::*;
use crate::errors::SpectraError;
use crate::events::FundPublished;

#[derive(Accounts)]
pub struct PublishFund<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,

    #[account(
        mut,
        seeds = [b"fund", fund.creator.as_ref(), &fund.fund_id.to_le_bytes()],
        bump = fund.bump,
        constraint = fund.creator == creator.key() @ SpectraError::UnauthorizedCreator,
        constraint = !fund.is_published @ SpectraError::FundAlreadyPublished,
    )]
    pub fund: Account<'info, Fund>,

    #[account(
        init,
        payer = creator,
        space = Listing::LEN,
        seeds = [b"listing", fund.key().as_ref()],
        bump,
    )]
    pub listing: Account<'info, Listing>,

    pub system_program: Program<'info, System>,
}

pub fn handler(
    ctx: Context<PublishFund>,
    description: [u8; 128],
    fork_fee_lamports: u64,
) -> Result<()> {
    let clock = Clock::get()?;
    let fund = &mut ctx.accounts.fund;
    fund.is_published = true;

    let listing = &mut ctx.accounts.listing;
    listing.fund = fund.key();
    listing.creator = fund.creator;
    listing.fork_fee_lamports = fork_fee_lamports;
    listing.performance_fee_bps = fund.performance_fee_bps;
    listing.tier = fund.tier;
    listing.total_forkers = 0;
    listing.total_yield_generated = 0;
    listing.listed_at = clock.unix_timestamp;
    listing.description = description;
    listing.bump = ctx.bumps.listing;

    emit!(FundPublished {
        fund: fund.key(),
        creator: fund.creator,
        performance_fee_bps: fund.performance_fee_bps,
        timestamp: clock.unix_timestamp,
    });

    Ok(())
}
