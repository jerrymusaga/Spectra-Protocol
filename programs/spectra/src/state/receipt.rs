use anchor_lang::prelude::*;

#[account]
pub struct Receipt {
    pub fund: Pubkey,
    pub receipt_id: u64,
    pub action_type: u8,       // 0=Rebalance, 1=EmergencyWithdraw, 2=YieldHarvest
    pub timestamp: i64,

    // Signal that triggered
    pub signal_type: u8,
    pub signal_value_bps: i64,
    pub threshold_bps: i64,

    // Allocation change
    pub prev_allocations: [u16; 3],
    pub new_allocations: [u16; 3],

    // Amounts moved
    pub amounts_moved: [u64; 3],

    // Performance snapshot
    pub fund_nav: u64,
    pub share_price_bps: u64,

    pub bump: u8,
}

impl Receipt {
    pub const LEN: usize = 8
        + 32  // fund
        + 8   // receipt_id
        + 1   // action_type
        + 8   // timestamp
        + 1   // signal_type
        + 8   // signal_value_bps
        + 8   // threshold_bps
        + 6   // prev_allocations
        + 6   // new_allocations
        + 24  // amounts_moved
        + 8   // fund_nav
        + 8   // share_price_bps
        + 1;  // bump
}
