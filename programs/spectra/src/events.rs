use anchor_lang::prelude::*;

#[event] pub struct FundCreated { pub fund: Pubkey, pub creator: Pubkey, pub fund_id: u64, pub timestamp: i64 }
#[event] pub struct DepositMade { pub fund: Pubkey, pub depositor: Pubkey, pub amount: u64, pub shares_minted: u64, pub timestamp: i64 }
#[event] pub struct WithdrawalMade { pub fund: Pubkey, pub depositor: Pubkey, pub shares_burned: u64, pub amount_returned: u64, pub timestamp: i64 }
#[event] pub struct DeploymentAuthorized { pub fund: Pubkey, pub agent: Pubkey, pub amount: u64, pub venue_hint: u8, pub timestamp: i64 }
#[event] pub struct DeploymentReturned { pub fund: Pubkey, pub agent: Pubkey, pub amount: u64, pub timestamp: i64 }
#[event] pub struct ReceiptLogged {
    pub fund: Pubkey, pub receipt_id: u64, pub signal_type: u8, pub signal_value_bps: i64,
    pub prev_allocations: [u16; 5], pub new_allocations: [u16; 5], pub fund_nav: u64, pub timestamp: i64,
}
#[event] pub struct FundPublished { pub fund: Pubkey, pub creator: Pubkey, pub timestamp: i64 }
#[event] pub struct FundForked { pub source_fund: Pubkey, pub forked_fund: Pubkey, pub forker: Pubkey, pub fork_fee_paid: u64, pub timestamp: i64 }
