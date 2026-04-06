use anchor_lang::prelude::*;

#[error_code]
pub enum SpectraError {
    #[msg("Allocations must sum to 10000")] InvalidAllocationSum,
    #[msg("Unauthorized agent")] UnauthorizedAgent,
    #[msg("Unauthorized creator")] UnauthorizedCreator,
    #[msg("Fund not published")] FundNotPublished,
    #[msg("Fund already published")] FundAlreadyPublished,
    #[msg("Insufficient shares")] InsufficientShares,
    #[msg("Zero deposit")] ZeroDeposit,
    #[msg("Performance fee exceeds 20%")] ExcessivePerformanceFee,
    #[msg("Invalid rule count")] InvalidRuleCount,
    #[msg("Cannot fork own fund")] CannotForkOwnFund,
    #[msg("Math overflow")] MathOverflow,
    #[msg("Empty fund name")] EmptyFundName,
    #[msg("Deployment exceeds limit")] DeploymentExceedsLimit,
    #[msg("Deployment cooldown active")] DeploymentCooldown,
    #[msg("Outstanding deployment too large")] OutstandingDeploymentTooLarge,
}
