use anchor_lang::prelude::*;
use crate::state::*;
use crate::errors::SpectraError;
use crate::events::ReceiptLogged;

#[derive(Accounts)]
pub struct LogReceipt<'info> {
    #[account(mut)] pub agent: Signer<'info>,
    #[account(mut, seeds = [b"fund", fund.creator.as_ref(), &fund.fund_id.to_le_bytes()], bump = fund.bump,
        constraint = fund.agent_authority == agent.key() @ SpectraError::UnauthorizedAgent)]
    pub fund: Account<'info, Fund>,
    #[account(init, payer = agent, space = Receipt::LEN,
        seeds = [b"receipt", fund.key().as_ref(), &fund.receipt_count.to_le_bytes()], bump)]
    pub receipt: Account<'info, Receipt>,
    pub system_program: Program<'info, System>,
}

pub fn handler(ctx: Context<LogReceipt>, new_allocations: [u16; 5], signal_type: u8,
    signal_value_bps: i64, amounts_moved: [u64; 5], fund_nav: u64,
    venues_touched: [u8; 5], swap_rates: [u64; 2]) -> Result<()> {
    let sum: u32 = new_allocations.iter().map(|a| *a as u32).sum();
    require!(sum == 10000, SpectraError::InvalidAllocationSum);
    let clock = Clock::get()?;
    let fund = &mut ctx.accounts.fund;
    let prev = [fund.venue_allocations[0].allocation_bps, fund.venue_allocations[1].allocation_bps,
        fund.venue_allocations[2].allocation_bps, fund.venue_allocations[3].allocation_bps,
        fund.venue_allocations[4].allocation_bps];
    let threshold_bps = fund.signal_rules.iter()
        .find(|r| r.is_active && r.signal_type == signal_type).map(|r| r.threshold_bps).unwrap_or(0);
    let share_price_bps = if fund.total_shares > 0 { (fund_nav as u128 * 10000 / fund.total_shares as u128) as u64 } else { 10000 };
    for i in 0..5 { fund.venue_allocations[i].allocation_bps = new_allocations[i]; }
    fund.last_rebalance_ts = clock.unix_timestamp;
    fund.rebalance_count += 1;
    let receipt = &mut ctx.accounts.receipt;
    receipt.fund = fund.key(); receipt.receipt_id = fund.receipt_count;
    receipt.action_type = 0; receipt.timestamp = clock.unix_timestamp;
    receipt.signal_type = signal_type; receipt.signal_value_bps = signal_value_bps;
    receipt.threshold_bps = threshold_bps;
    receipt.prev_allocations = prev; receipt.new_allocations = new_allocations;
    receipt.amounts_moved = amounts_moved; receipt.fund_nav = fund_nav;
    receipt.share_price_bps = share_price_bps; receipt.venues_touched = venues_touched;
    receipt.swap_rates = swap_rates; receipt.bump = ctx.bumps.receipt;
    fund.receipt_count += 1;
    emit!(ReceiptLogged { fund: fund.key(), receipt_id: receipt.receipt_id, signal_type, signal_value_bps,
        prev_allocations: prev, new_allocations, fund_nav, timestamp: clock.unix_timestamp });
    Ok(())
}
