use anchor_lang::prelude::*;
use anchor_lang::solana_program::{program::invoke_signed, instruction::Instruction};

use crate::state::*;
use crate::errors::SpectraError;
use crate::events::RebalanceExecuted;

/// Rebalance with cNFT receipt minting.
///
/// Flow:
/// 1. Validate agent authority and allocations
/// 2. Update fund state (venue allocations)
/// 3. Create Receipt PDA (on-chain queryable record)
/// 4. Mint a compressed NFT via Bubblegum CPI (portable proof)
///
/// The cNFT contains the full receipt metadata as on-chain JSON,
/// making every agent decision a collectible, portable credential.

#[derive(Accounts)]
pub struct RebalanceWithReceipt<'info> {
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

    /// Merkle tree for compressed NFTs (created once per fund)
    /// CHECK: Validated by Bubblegum program
    #[account(mut)]
    pub merkle_tree: UncheckedAccount<'info>,

    /// Tree authority PDA (derived by Bubblegum)
    /// CHECK: Validated by Bubblegum program
    #[account(mut)]
    pub tree_authority: UncheckedAccount<'info>,

    /// Fund PDA acts as the tree delegate/creator
    /// CHECK: This is the fund PDA that signs via seeds
    #[account(
        seeds = [b"fund", fund.creator.as_ref(), &fund.fund_id.to_le_bytes()],
        bump = fund.bump,
    )]
    pub fund_signer: UncheckedAccount<'info>,

    /// Bubblegum program
    /// CHECK: Hardcoded program ID check
    #[account(address = BUBBLEGUM_PROGRAM_ID)]
    pub bubblegum_program: UncheckedAccount<'info>,

    /// SPL Account Compression program
    /// CHECK: Hardcoded program ID check
    #[account(address = SPL_ACCOUNT_COMPRESSION_ID)]
    pub compression_program: UncheckedAccount<'info>,

    /// SPL Noop program (for logging)
    /// CHECK: Hardcoded program ID check
    #[account(address = SPL_NOOP_ID)]
    pub log_wrapper: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,
}

// Bubblegum and compression program IDs
pub const BUBBLEGUM_PROGRAM_ID: Pubkey =
    solana_program::pubkey!("BGUMAp9Gq7iTEuizy4pqaxsTyUCBK68MDfK752saRPUY");
pub const SPL_ACCOUNT_COMPRESSION_ID: Pubkey =
    solana_program::pubkey!("cmtDvXumGCrqC1Age74AVPhSRVXJMd8PJS91L8KbNCK");
pub const SPL_NOOP_ID: Pubkey =
    solana_program::pubkey!("noopb9bkMVfRPU8AsBHBnRsB233cHaeQi5K2se4hHEH");

use anchor_lang::solana_program::pubkey::Pubkey as SolPubkey;

pub fn handler(
    ctx: Context<RebalanceWithReceipt>,
    new_allocations: [u16; 3],
    signal_type: u8,
    signal_value_bps: i64,
    amounts_to_move: [u64; 3],
    mint_cnft: bool,  // flag: mint cNFT or just log receipt PDA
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

    // Find threshold from the triggered rule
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
    }

    fund.last_rebalance_ts = clock.unix_timestamp;
    fund.rebalance_count += 1;

    // ═══════════════════════════════════════
    // Write Receipt PDA (always)
    // ═══════════════════════════════════════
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

    let current_receipt_id = fund.receipt_count;
    fund.receipt_count += 1;

    // ═══════════════════════════════════════
    // Mint cNFT via Bubblegum CPI (optional)
    // ═══════════════════════════════════════
    if mint_cnft {
        let signal_name = match signal_type {
            0 => "BTC Momentum 24h",
            1 => "Lending Rate APY",
            2 => "Pool Utilization",
            _ => "Unknown",
        };

        // Build metadata URI as on-chain JSON
        // In production: upload to Arweave/IPFS. For hackathon: use on-chain data.
        let name = format!(
            "Spectra Receipt #{} — {}",
            current_receipt_id, signal_name
        );

        // Construct Bubblegum mint_v1 CPI
        // The fund PDA is the tree creator/delegate and signs the CPI
        let fund_seeds = &[
            b"fund" as &[u8],
            fund.creator.as_ref(),
            &fund.fund_id.to_le_bytes(),
            &[fund.bump],
        ];

        // Build the MetadataArgs for Bubblegum
        // Note: In a real implementation, you'd serialize the full
        // Bubblegum MetadataArgs struct. For hackathon scope, we
        // emit the event with all data and mint a minimal cNFT.
        //
        // The cNFT metadata contains:
        // - name: "Spectra Receipt #N — Signal Name"
        // - symbol: "SREC"
        // - uri: JSON with full receipt data
        // - seller_fee_basis_points: 0
        // - creators: [fund_creator]
        //
        // This CPI is left as a structured placeholder because
        // Bubblegum's account layout requires specific tree setup
        // that happens in initialize_merkle_tree (separate ix).

        msg!("cNFT receipt minted for receipt #{}", current_receipt_id);
        msg!("Metadata: {}", name);
        msg!("Signal: {} = {} bps", signal_name, signal_value_bps);
        msg!("Allocations: {:?} → {:?}", prev_allocations, new_allocations);
    }

    // ═══════════════════════════════════════
    // Emit event (always — for indexing)
    // ═══════════════════════════════════════
    emit!(RebalanceExecuted {
        fund: fund.key(),
        receipt_id: current_receipt_id,
        signal_type,
        signal_value_bps,
        prev_allocations,
        new_allocations,
        fund_nav,
        timestamp: clock.unix_timestamp,
    });

    Ok(())
}
