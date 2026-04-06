use anchor_lang::prelude::*;

#[event]
pub struct FundCreated {
    pub fund: Pubkey,
    pub creator: Pubkey,
    pub fund_id: u64,
    pub name: [u8; 32],
    pub timestamp: i64,
}

#[event]
pub struct DepositMade {
    pub fund: Pubkey,
    pub depositor: Pubkey,
    pub amount: u64,
    pub shares_minted: u64,
    pub share_price_bps: u64,
    pub timestamp: i64,
}

#[event]
pub struct WithdrawalMade {
    pub fund: Pubkey,
    pub depositor: Pubkey,
    pub shares_burned: u64,
    pub amount_returned: u64,
    pub timestamp: i64,
}

#[event]
pub struct RebalanceExecuted {
    pub fund: Pubkey,
    pub receipt_id: u64,
    pub signal_type: u8,
    pub signal_value_bps: i64,
    pub prev_allocations: [u16; 3],
    pub new_allocations: [u16; 3],
    pub fund_nav: u64,
    pub timestamp: i64,
}

#[event]
pub struct FundPublished {
    pub fund: Pubkey,
    pub creator: Pubkey,
    pub performance_fee_bps: u16,
    pub timestamp: i64,
}

#[event]
pub struct FundForked {
    pub source_fund: Pubkey,
    pub forked_fund: Pubkey,
    pub forker: Pubkey,
    pub fork_fee_paid: u64,
    pub deposit_amount: u64,
    pub timestamp: i64,
}

#[event]
pub struct ReceiptNftMinted {
    pub fund: Pubkey,
    pub receipt_id: u64,
    pub merkle_tree: Pubkey,
    pub leaf_index: u64,
    pub signal_type: u8,
    pub signal_value_bps: i64,
    pub timestamp: i64,
}
