use anchor_lang::prelude::*;

// ═══════════════════════════════════════════════════
// FUND — Core state for each managed strategy vault
// ═══════════════════════════════════════════════════

#[account]
pub struct Fund {
    pub creator: Pubkey,
    pub fund_id: u64,
    pub name: [u8; 32],

    // Vault & shares
    pub vault_bump: u8,
    pub share_mint: Pubkey,
    pub usdc_mint: Pubkey,
    pub total_deposited: u64,
    pub total_shares: u64,

    // Agent
    pub agent_authority: Pubkey,
    pub last_rebalance_ts: i64,
    pub rebalance_count: u64,

    // Strategy config
    pub signal_rules: [SignalRule; 3],
    pub active_rules: u8,
    pub venue_allocations: [VenueAllocation; 3],

    // Marketplace
    pub is_published: bool,
    pub performance_fee_bps: u16,
    pub fork_count: u32,
    pub forked_from: Pubkey, // Pubkey::default() if original
    pub tier: u8,            // 0=Unverified, 1=Proven, 2=BattleTested, 3=Elite
    pub created_at: i64,

    // Receipt tracking
    pub receipt_count: u64,
    pub merkle_tree: Pubkey,  // cNFT merkle tree for this fund

    pub bump: u8,
}

impl Fund {
    pub const LEN: usize = 8  // discriminator
        + 32  // creator
        + 8   // fund_id
        + 32  // name
        + 1   // vault_bump
        + 32  // share_mint
        + 32  // usdc_mint
        + 8   // total_deposited
        + 8   // total_shares
        + 32  // agent_authority
        + 8   // last_rebalance_ts
        + 8   // rebalance_count
        + (SignalRule::LEN * 3) // signal_rules
        + 1   // active_rules
        + (VenueAllocation::LEN * 3) // venue_allocations
        + 1   // is_published
        + 2   // performance_fee_bps
        + 4   // fork_count
        + 32  // forked_from
        + 1   // tier
        + 8   // created_at
        + 8   // receipt_count
        + 32  // merkle_tree
        + 1;  // bump

    pub fn update_tier(&mut self) {
        let now = Clock::get().unwrap().unix_timestamp;
        let age_days = (now - self.created_at) / 86400;

        self.tier = if age_days >= 90 && self.fork_count >= 25 {
            3 // Elite
        } else if age_days >= 30 && self.fork_count >= 10 {
            2 // BattleTested
        } else if age_days >= 7 && self.fork_count >= 3 {
            1 // Proven
        } else {
            0 // Unverified
        };
    }
}


// ═══════════════════════════════════════════════════
// SIGNAL RULES
// ═══════════════════════════════════════════════════

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Default)]
pub struct SignalRule {
    pub signal_type: u8,         // 0=BtcMomentum24h, 1=LendingRateApy, 2=PoolUtilization
    pub operator: u8,            // 0=GreaterThan, 1=LessThan
    pub threshold_bps: i64,
    pub target_allocations: [u16; 3], // must sum to 10000
    pub is_active: bool,
}

impl SignalRule {
    pub const LEN: usize = 1 + 1 + 8 + (2 * 3) + 1;
}


// ═══════════════════════════════════════════════════
// VENUE ALLOCATION
// ═══════════════════════════════════════════════════

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Default)]
pub struct VenueAllocation {
    pub venue_type: u8,          // 0=Idle, 1=KaminoLending, 2=MockVenueA, 3=MockVenueB
    pub allocation_bps: u16,
    pub deployed_amount: u64,
    pub last_known_apy_bps: u16,
}

impl VenueAllocation {
    pub const LEN: usize = 1 + 2 + 8 + 2;
}
