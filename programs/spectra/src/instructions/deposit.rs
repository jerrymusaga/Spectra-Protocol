use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, MintTo, Token, TokenAccount, Transfer};
use anchor_spl::associated_token::AssociatedToken;
use crate::state::*;
use crate::errors::SpectraError;
use crate::events::DepositMade;

#[derive(Accounts)]
pub struct Deposit<'info> {
    #[account(mut)] pub depositor: Signer<'info>,
    #[account(mut, seeds = [b"fund", fund.creator.as_ref(), &fund.fund_id.to_le_bytes()], bump = fund.bump)]
    pub fund: Account<'info, Fund>,
    #[account(mut, token::mint = fund.usdc_mint, token::authority = depositor)]
    pub depositor_usdc: Account<'info, TokenAccount>,
    #[account(mut, associated_token::mint = usdc_mint, associated_token::authority = fund)]
    pub vault: Account<'info, TokenAccount>,
    pub usdc_mint: Account<'info, Mint>,
    #[account(mut, seeds = [b"shares", fund.key().as_ref()], bump)]
    pub share_mint: Account<'info, Mint>,
    #[account(init_if_needed, payer = depositor, associated_token::mint = share_mint, associated_token::authority = depositor)]
    pub depositor_shares: Account<'info, TokenAccount>,
    #[account(init_if_needed, payer = depositor, space = Position::LEN,
        seeds = [b"position", fund.key().as_ref(), depositor.key().as_ref()], bump)]
    pub position: Account<'info, Position>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

pub fn handler(ctx: Context<Deposit>, amount: u64) -> Result<()> {
    require!(amount > 0, SpectraError::ZeroDeposit);
    let fund = &ctx.accounts.fund;
    let clock = Clock::get()?;
    let shares_to_mint = if fund.total_shares == 0 { amount } else {
        let total_nav = ctx.accounts.vault.amount + fund.deployed_to_agent;
        amount.checked_mul(fund.total_shares).ok_or(SpectraError::MathOverflow)?
            .checked_div(total_nav).ok_or(SpectraError::MathOverflow)?
    };
    token::transfer(CpiContext::new(ctx.accounts.token_program.to_account_info(),
        Transfer { from: ctx.accounts.depositor_usdc.to_account_info(),
            to: ctx.accounts.vault.to_account_info(), authority: ctx.accounts.depositor.to_account_info() }), amount)?;
    let seeds = &[b"fund" as &[u8], ctx.accounts.fund.creator.as_ref(),
        &ctx.accounts.fund.fund_id.to_le_bytes(), &[ctx.accounts.fund.bump]];
    token::mint_to(CpiContext::new_with_signer(ctx.accounts.token_program.to_account_info(),
        MintTo { mint: ctx.accounts.share_mint.to_account_info(),
            to: ctx.accounts.depositor_shares.to_account_info(),
            authority: ctx.accounts.fund.to_account_info() }, &[seeds]), shares_to_mint)?;
    let fund = &mut ctx.accounts.fund;
    fund.total_deposited = fund.total_deposited.checked_add(amount).ok_or(SpectraError::MathOverflow)?;
    fund.total_shares = fund.total_shares.checked_add(shares_to_mint).ok_or(SpectraError::MathOverflow)?;
    let position = &mut ctx.accounts.position;
    if position.fund == Pubkey::default() {
        position.fund = fund.key(); position.depositor = ctx.accounts.depositor.key();
        position.deposit_ts = clock.unix_timestamp; position.is_forker = false; position.bump = ctx.bumps.position;
    }
    position.shares = position.shares.checked_add(shares_to_mint).ok_or(SpectraError::MathOverflow)?;
    position.deposited_amount = position.deposited_amount.checked_add(amount).ok_or(SpectraError::MathOverflow)?;
    emit!(DepositMade { fund: fund.key(), depositor: ctx.accounts.depositor.key(), amount, shares_minted: shares_to_mint, timestamp: clock.unix_timestamp });
    Ok(())
}
