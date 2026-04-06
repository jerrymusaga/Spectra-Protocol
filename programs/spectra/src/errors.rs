use anchor_lang::prelude::*;

#[error_code]
pub enum SpectraError {
    #[msg("Allocation basis points must sum to 10000")]
    InvalidAllocationSum,

    #[msg("Unauthorized: signer is not the agent authority")]
    UnauthorizedAgent,

    #[msg("Unauthorized: signer is not the fund creator")]
    UnauthorizedCreator,

    #[msg("Fund is not published to the marketplace")]
    FundNotPublished,

    #[msg("Fund is already published")]
    FundAlreadyPublished,

    #[msg("Insufficient shares for withdrawal")]
    InsufficientShares,

    #[msg("Deposit amount must be greater than zero")]
    ZeroDeposit,

    #[msg("Performance fee exceeds maximum of 2000 bps (20%)")]
    ExcessivePerformanceFee,

    #[msg("Signal rules count must be between 1 and 3")]
    InvalidRuleCount,

    #[msg("Cannot fork your own fund")]
    CannotForkOwnFund,

    #[msg("Math overflow")]
    MathOverflow,

    #[msg("Fund name cannot be empty")]
    EmptyFundName,
}
