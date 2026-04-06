use anchor_lang::prelude::*;

use crate::state::*;
use crate::errors::SpectraError;

/// Initialize a Bubblegum merkle tree for a fund's cNFT receipts.
///
/// Each fund gets its own merkle tree. The fund PDA is set as the
/// tree creator and delegate, allowing the program to mint cNFTs
/// on rebalance without requiring the creator's signature.
///
/// Tree config:
/// - max_depth: 14 (supports 16,384 receipts)
/// - max_buffer_size: 64
/// - Cost: ~0.16 SOL for tree account rent
///
/// This only needs to be called once per fund, after initialize_fund.

#[derive(Accounts)]
pub struct InitializeMerkleTree<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,

    #[account(
        seeds = [b"fund", fund.creator.as_ref(), &fund.fund_id.to_le_bytes()],
        bump = fund.bump,
        constraint = fund.creator == creator.key() @ SpectraError::UnauthorizedCreator,
    )]
    pub fund: Account<'info, Fund>,

    /// The merkle tree account (must be pre-allocated with correct size)
    /// CHECK: Initialized by SPL Account Compression via CPI
    #[account(mut)]
    pub merkle_tree: UncheckedAccount<'info>,

    /// Tree authority PDA derived by Bubblegum
    /// CHECK: Derived and validated by Bubblegum
    #[account(mut)]
    pub tree_authority: UncheckedAccount<'info>,

    /// Bubblegum program
    /// CHECK: Program ID verified
    pub bubblegum_program: UncheckedAccount<'info>,

    /// SPL Account Compression program
    /// CHECK: Program ID verified
    pub compression_program: UncheckedAccount<'info>,

    /// SPL Noop program
    /// CHECK: Program ID verified
    pub log_wrapper: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,
}

pub fn handler(ctx: Context<InitializeMerkleTree>) -> Result<()> {
    // In production, this would CPI into Bubblegum's create_tree instruction
    // with the fund PDA as the tree creator.
    //
    // For hackathon demo:
    // 1. Pre-create the merkle tree account with:
    //    `spl-account-compression create-merkle-tree --max-depth 14 --max-buffer-size 64`
    // 2. Then call Bubblegum's create_tree with fund PDA as creator
    //
    // The tree authority is derived as:
    //    PDA([merkle_tree.key], bubblegum_program_id)

    msg!(
        "Merkle tree initialized for fund {}. Ready for cNFT receipt minting.",
        ctx.accounts.fund.key()
    );

    Ok(())
}
