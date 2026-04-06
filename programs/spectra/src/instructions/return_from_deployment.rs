use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};
use crate::state::*;
use crate::errors::SpectraError;
use crate::events::DeploymentReturned;

#[derive(Accounts)]
pub struct ReturnFromDeployment<'info> {
    #[account(mut)] pub agent: Signer<'info>,
    #[account(mut, seeds = [b"fund", fund.creator.as_ref(), &fund.fund_id.to_le_bytes()], bump = fund.bump,
        constraint = fund.agent_authority == agent.key() @ SpectraError::UnauthorizedAgent)]
    pub fund: Account<'info, Fund>,
    #[account(mut, associated_token::mint = usdc_mint, associated_token::authority = fund)]
    pub vault: Account<'info, TokenAccount>,
    pub usdc_mint: Account<'info, Mint>,
    #[account(mut, token::mint = usdc_mint, token::authority = agent)]
    pub agent_usdc: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

pub fn handler(ctx: Context<ReturnFromDeployment>, amount: u64) -> Result<()> {
    let clock = Clock::get()?;
    token::transfer(CpiContext::new(ctx.accounts.token_program.to_account_info(),
        Transfer { from: ctx.accounts.agent_usdc.to_account_info(), to: ctx.accounts.vault.to_account_info(),
            authority: ctx.accounts.agent.to_account_info() }), amount)?;
    let fund = &mut ctx.accounts.fund;
    fund.deployed_to_agent = fund.deployed_to_agent.saturating_sub(amount);
    emit!(DeploymentReturned { fund: fund.key(), agent: ctx.accounts.agent.key(), amount, timestamp: clock.unix_timestamp });
    Ok(())
}
