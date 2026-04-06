use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};
use crate::state::*;
use crate::errors::SpectraError;
use crate::events::DeploymentAuthorized;

#[derive(Accounts)]
pub struct AuthorizeDeployment<'info> {
    #[account(mut)] pub agent: Signer<'info>,
    #[account(mut, seeds = [b"fund", fund.creator.as_ref(), &fund.fund_id.to_le_bytes()], bump = fund.bump,
        constraint = fund.agent_authority == agent.key() @ SpectraError::UnauthorizedAgent)]
    pub fund: Account<'info, Fund>,
    #[account(mut, associated_token::mint = usdc_mint, associated_token::authority = fund)]
    pub vault: Account<'info, TokenAccount>,
    pub usdc_mint: Account<'info, Mint>,
    /// Agent's USDC token account to receive deployed funds
    #[account(mut, token::mint = usdc_mint, token::authority = agent)]
    pub agent_usdc: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

pub fn handler(ctx: Context<AuthorizeDeployment>, amount: u64, venue_hint: u8) -> Result<()> {
    let clock = Clock::get()?;
    let fund = &ctx.accounts.fund;
    require!(amount <= fund.max_single_deployment, SpectraError::DeploymentExceedsLimit);
    require!(fund.deployed_to_agent.checked_add(amount).ok_or(SpectraError::MathOverflow)?
        <= fund.total_deposited, SpectraError::OutstandingDeploymentTooLarge);
    if fund.deployment_cooldown > 0 {
        require!(clock.unix_timestamp - fund.last_deployment_ts >= fund.deployment_cooldown,
            SpectraError::DeploymentCooldown);
    }
    let seeds = &[b"fund" as &[u8], fund.creator.as_ref(), &fund.fund_id.to_le_bytes(), &[fund.bump]];
    token::transfer(CpiContext::new_with_signer(ctx.accounts.token_program.to_account_info(),
        Transfer { from: ctx.accounts.vault.to_account_info(), to: ctx.accounts.agent_usdc.to_account_info(),
            authority: ctx.accounts.fund.to_account_info() }, &[seeds]), amount)?;
    let fund = &mut ctx.accounts.fund;
    fund.deployed_to_agent = fund.deployed_to_agent.checked_add(amount).ok_or(SpectraError::MathOverflow)?;
    fund.last_deployment_ts = clock.unix_timestamp;
    emit!(DeploymentAuthorized { fund: fund.key(), agent: ctx.accounts.agent.key(), amount, venue_hint, timestamp: clock.unix_timestamp });
    Ok(())
}
