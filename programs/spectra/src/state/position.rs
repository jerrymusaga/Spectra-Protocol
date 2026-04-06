use anchor_lang::prelude::*;

#[account]
pub struct Position {
    pub fund: Pubkey,
    pub depositor: Pubkey,
    pub shares: u64,
    pub deposited_amount: u64,
    pub deposit_ts: i64,
    pub is_forker: bool,
    pub bump: u8,
}

impl Position {
    pub const LEN: usize = 8 + 32 + 32 + 8 + 8 + 8 + 1 + 1;
}
