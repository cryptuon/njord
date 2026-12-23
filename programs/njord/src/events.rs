use crate::state::*;
use anchor_lang::prelude::*;

#[event]
pub struct CampaignCreated {
    pub campaign: Pubkey,
    pub company: Pubkey,
    pub mint: Pubkey,
    pub campaign_id: u64,
    pub commission_type: CommissionType,
    pub commission_value: u16,
    pub budget: u64,
    pub hold_period: i64,
    pub min_affiliate_tier: AffiliateTier,
}

#[event]
pub struct CampaignFunded {
    pub campaign: Pubkey,
    pub amount: u64,
    pub budget: u64,
}

#[event]
pub struct AffiliateRegistered {
    pub affiliate: Pubkey,
    pub registration: Pubkey,
    pub campaign: Pubkey,
    pub wallet: Pubkey,
    pub tier: AffiliateTier,
    pub approved: bool,
}

#[event]
pub struct AttributionRecorded {
    pub attribution: Pubkey,
    pub campaign: Pubkey,
    pub affiliate: Pubkey,
    pub bridge: Pubkey,
    pub customer_hash: [u8; 32],
    pub action_value: u64,
    pub commission: u64,
    pub fraud_score: u8,
    pub release_time: i64,
    pub spent: u64,
    pub total_attributions: u64,
}

#[event]
pub struct AttributionSettled {
    pub attribution: Pubkey,
    pub net_commission: u64,
    pub settled_at: i64,
}

#[event]
pub struct BridgeRegistered {
    pub bridge: Pubkey,
    pub operator: Pubkey,
    pub stake_amount: u64,
    pub tier: BridgeTier,
}

#[event]
pub struct ChallengeCreated {
    pub challenge: Pubkey,
    pub attribution: Pubkey,
    pub challenger: Pubkey,
    pub challenger_type: ChallengerType,
    pub bond_amount: u64,
    pub evidence_uri: String,
}

#[event]
pub struct ChallengeResolved {
    pub challenge: Pubkey,
    pub attribution: Pubkey,
    pub campaign: Pubkey,
    pub spent: u64,
    pub outcome: ChallengeOutcome,
    pub resolved_by: Pubkey,
}
