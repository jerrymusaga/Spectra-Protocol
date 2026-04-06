use anchor_lang::prelude::*;

#[account]
pub struct Fund {
    pub creator: Pubkey,
    pub fund_id: u64,
    pub name: [u8; 32],
    pub vault_bump: u8,
    pub share_mint: Pubkey,
    pub usdc_mint: Pubkey,
    pub total_deposited: u64,
    pub total_shares: u64,
    // Agent
    pub agent_authority: Pubkey,
    pub last_rebalance_ts: i64,
    pub rebalance_count: u64,
    pub deployed_to_agent: u64,
    pub last_deployment_ts: i64,
    pub max_single_deployment: u64,
    pub deployment_cooldown: i64,
    // Strategy
    pub signal_rules: [SignalRule; 3],
    pub active_rules: u8,
    pub venue_allocations: [VenueAllocation; 5],
    // Marketplace
    pub is_published: bool,
    pub performance_fee_bps: u16,
    pub fork_count: u32,
    pub forked_from: Pubkey,
    pub tier: u8,
    pub created_at: i64,
    pub receipt_count: u64,
    pub merkle_tree: Pubkey,
    pub bump: u8,
}

impl Fund {
    pub const LEN: usize = 8 + 32 + 8 + 32 + 1 + 32 + 32 + 8 + 8
        + 32 + 8 + 8 + 8 + 8 + 8 + 8
        + (SignalRule::LEN * 3) + 1
        + (VenueAllocation::LEN * 5)
        + 1 + 2 + 4 + 32 + 1 + 8 + 8 + 32 + 1;

    pub fn update_tier(&mut self) {
        let now = Clock::get().unwrap().unix_timestamp;
        let age_days = (now - self.created_at) / 86400;
        self.tier = if age_days >= 90 && self.fork_count >= 25 { 3 }
        else if age_days >= 30 && self.fork_count >= 10 { 2 }
        else if age_days >= 7 && self.fork_count >= 3 { 1 }
        else { 0 };
    }
}

// 0=SolMomentum24h, 1=UsdcLendingApy, 2=JlpApy, 3=SolLendingApy, 4=LpVaultApy
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Default)]
pub struct SignalRule {
    pub signal_type: u8,
    pub operator: u8,     // 0=GreaterThan, 1=LessThan
    pub threshold_bps: i64,
    pub target_allocations: [u16; 5], // must sum to 10000
    pub is_active: bool,
}

impl SignalRule {
    pub const LEN: usize = 1 + 1 + 8 + (2 * 5) + 1;
}

// 0=Idle, 1=KaminoUsdcLend, 2=KaminoSolLend, 3=JupiterJlp, 4=KaminoJlpMultiply
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Default)]
pub struct VenueAllocation {
    pub venue_type: u8,
    pub allocation_bps: u16,
    pub deployed_amount: u64,
    pub last_known_apy_bps: u16,
}

impl VenueAllocation {
    pub const LEN: usize = 1 + 2 + 8 + 2;
}
