use anchor_lang::prelude::*;

use crate::state::*;
use crate::errors::SpectraError;
use crate::events::RebalanceExecuted;

#[derive(Accounts)]
pub struct Rebalance<'info> {
    #[account(mut)]
    pub agent: Signer<'info>,

    #[account(
        mut,
        seeds = [b"fund", fund.creator.as_ref(), &fund.fund_id.to_le_bytes()],
        bump = fund.bump,
        constraint = fund.agent_authority == agent.key() @ SpectraError::UnauthorizedAgent,
    )]
    pub fund: Account<'info, Fund>,

    #[account(
        init,
        payer = agent,
        space = Receipt::LEN,
        seeds = [b"receipt", fund.key().as_ref(), &fund.receipt_count.to_le_bytes()],
        bump,
    )]
    pub receipt: Account<'info, Receipt>,

    pub system_program: Program<'info, System>,
}

pub fn handler(
    ctx: Context<Rebalance>,
    new_allocations: [u16; 3],
    signal_type: u8,
    signal_value_bps: i64,
    amounts_to_move: [u64; 3],
) -> Result<()> {
    // Validate allocations sum to 10000
    let sum: u32 = new_allocations.iter().map(|a| *a as u32).sum();
    require!(sum == 10000, SpectraError::InvalidAllocationSum);

    let clock = Clock::get()?;
    let fund = &mut ctx.accounts.fund;

    // Capture previous state
    let prev_allocations = [
        fund.venue_allocations[0].allocation_bps,
        fund.venue_allocations[1].allocation_bps,
        fund.venue_allocations[2].allocation_bps,
    ];

    // Find the triggered rule's threshold
    let threshold_bps = fund.signal_rules
        .iter()
        .find(|r| r.is_active && r.signal_type == signal_type)
        .map(|r| r.threshold_bps)
        .unwrap_or(0);

    // Calculate NAV snapshot
    let fund_nav = fund.venue_allocations.iter().map(|v| v.deployed_amount).sum::<u64>();
    let share_price_bps = if fund.total_shares > 0 {
        (fund_nav as u128 * 10000 / fund.total_shares as u128) as u64
    } else {
        10000
    };

    // Update allocations
    for i in 0..3 {
        fund.venue_allocations[i].allocation_bps = new_allocations[i];
        // In production: CPI to venues here
        // For hackathon: update deployed_amount based on amounts_to_move
    }

    fund.last_rebalance_ts = clock.unix_timestamp;
    fund.rebalance_count += 1;

    // Write receipt
    let receipt = &mut ctx.accounts.receipt;
    receipt.fund = fund.key();
    receipt.receipt_id = fund.receipt_count;
    receipt.action_type = 0; // Rebalance
    receipt.timestamp = clock.unix_timestamp;
    receipt.signal_type = signal_type;
    receipt.signal_value_bps = signal_value_bps;
    receipt.threshold_bps = threshold_bps;
    receipt.prev_allocations = prev_allocations;
    receipt.new_allocations = new_allocations;
    receipt.amounts_moved = amounts_to_move;
    receipt.fund_nav = fund_nav;
    receipt.share_price_bps = share_price_bps;
    receipt.bump = ctx.bumps.receipt;

    fund.receipt_count += 1;

    emit!(RebalanceExecuted {
        fund: fund.key(),
        receipt_id: receipt.receipt_id,
        signal_type,
        signal_value_bps,
        prev_allocations,
        new_allocations,
        fund_nav,
        timestamp: clock.unix_timestamp,
    });

    Ok(())
}
