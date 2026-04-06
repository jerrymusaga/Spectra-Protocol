use anchor_lang::prelude::*;

#[account]
pub struct Listing {
    pub fund: Pubkey,
    pub creator: Pubkey,
    pub fork_fee_lamports: u64,
    pub performance_fee_bps: u16,
    pub tier: u8,
    pub total_forkers: u32,
    pub total_yield_generated: u64,
    pub listed_at: i64,
    pub description: [u8; 128],
    pub bump: u8,
}

impl Listing {
    pub const LEN: usize = 8 + 32 + 32 + 8 + 2 + 1 + 4 + 8 + 8 + 128 + 1;
}
