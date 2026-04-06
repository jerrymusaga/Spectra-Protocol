use anchor_lang::prelude::*;

#[account]
pub struct Receipt {
    pub fund: Pubkey,
    pub receipt_id: u64,
    pub action_type: u8,
    pub timestamp: i64,
    pub signal_type: u8,
    pub signal_value_bps: i64,
    pub threshold_bps: i64,
    pub prev_allocations: [u16; 5],
    pub new_allocations: [u16; 5],
    pub amounts_moved: [u64; 5],
    pub fund_nav: u64,
    pub share_price_bps: u64,
    pub venues_touched: [u8; 5],  // which venues were involved
    pub swap_rates: [u64; 2],     // SOL/USDC rate, JLP/USDC rate at time of action
    pub bump: u8,
}

impl Receipt {
    pub const LEN: usize = 8 + 32 + 8 + 1 + 8 + 1 + 8 + 8
        + 10 + 10 + 40 + 8 + 8 + 5 + 16 + 1;
}
