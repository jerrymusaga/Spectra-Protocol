use anchor_lang::prelude::*;
use anchor_spl::token::{self, Burn, Mint, Token, TokenAccount, Transfer};

use crate::state::*;
use crate::errors::SpectraError;
use crate::events::WithdrawalMade;

#[derive(Accounts)]
pub struct Withdraw<'info> {
    #[account(mut)]
    pub depositor: Signer<'info>,

    #[account(
        mut,
        seeds = [b"fund", fund.creator.as_ref(), &fund.fund_id.to_le_bytes()],
        bump = fund.bump,
    )]
    pub fund: Account<'info, Fund>,

    #[account(
        mut,
        associated_token::mint = usdc_mint,
        associated_token::authority = fund,
    )]
    pub vault: Account<'info, TokenAccount>,

    pub usdc_mint: Account<'info, Mint>,

    #[account(
        mut,
        seeds = [b"shares", fund.key().as_ref()],
        bump,
    )]
    pub share_mint: Account<'info, Mint>,

    #[account(
        mut,
        token::mint = share_mint,
        token::authority = depositor,
    )]
    pub depositor_shares: Account<'info, TokenAccount>,

    #[account(
        mut,
        token::mint = usdc_mint,
        token::authority = depositor,
    )]
    pub depositor_usdc: Account<'info, TokenAccount>,

    #[account(
        mut,
        seeds = [b"position", fund.key().as_ref(), depositor.key().as_ref()],
        bump = position.bump,
    )]
    pub position: Account<'info, Position>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

pub fn handler(ctx: Context<Withdraw>, shares_to_burn: u64) -> Result<()> {
    require!(shares_to_burn > 0, SpectraError::ZeroDeposit);
    require!(
        ctx.accounts.position.shares >= shares_to_burn,
        SpectraError::InsufficientShares
    );

    let fund = &ctx.accounts.fund;
    let vault_balance = ctx.accounts.vault.amount;

    // Calculate USDC to return: shares_to_burn / total_shares * vault_balance
    // Note: in production, NAV includes deployed amounts. For hackathon, use vault balance.
    let amount_to_return = (shares_to_burn as u128)
        .checked_mul(vault_balance as u128)
        .ok_or(SpectraError::MathOverflow)?
        .checked_div(fund.total_shares as u128)
        .ok_or(SpectraError::MathOverflow)? as u64;

    // Burn share tokens
    token::burn(
        CpiContext::new(
            ctx.accounts.token_program.to_account_info(),
            Burn {
                mint: ctx.accounts.share_mint.to_account_info(),
                from: ctx.accounts.depositor_shares.to_account_info(),
                authority: ctx.accounts.depositor.to_account_info(),
            },
        ),
        shares_to_burn,
    )?;

    // Transfer USDC from vault to depositor (PDA signs)
    let seeds = &[
        b"fund",
        ctx.accounts.fund.creator.as_ref(),
        &ctx.accounts.fund.fund_id.to_le_bytes(),
        &[ctx.accounts.fund.bump],
    ];
    let signer_seeds = &[&seeds[..]];

    token::transfer(
        CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            Transfer {
                from: ctx.accounts.vault.to_account_info(),
                to: ctx.accounts.depositor_usdc.to_account_info(),
                authority: ctx.accounts.fund.to_account_info(),
            },
            signer_seeds,
        ),
        amount_to_return,
    )?;

    // Update state
    let clock = Clock::get()?;
    let fund = &mut ctx.accounts.fund;
    fund.total_shares = fund.total_shares.checked_sub(shares_to_burn).ok_or(SpectraError::MathOverflow)?;

    let position = &mut ctx.accounts.position;
    position.shares = position.shares.checked_sub(shares_to_burn).ok_or(SpectraError::MathOverflow)?;

    emit!(WithdrawalMade {
        fund: fund.key(),
        depositor: ctx.accounts.depositor.key(),
        shares_burned: shares_to_burn,
        amount_returned: amount_to_return,
        timestamp: clock.unix_timestamp,
    });

    Ok(())
}
