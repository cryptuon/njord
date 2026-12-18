use anchor_lang::prelude::*;

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Default, Debug)]
pub enum BridgeStatus {
    #[default]
    Active,
    Inactive,
    Suspended,
    Unbonding,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Default, PartialOrd, Ord, Debug)]
pub enum BridgeTier {
    #[default]
    Bronze,
    Silver,
    Gold,
    Platinum,
}

impl BridgeTier {
    /// Minimum stake required for each tier
    pub fn min_stake(&self) -> u64 {
        match self {
            BridgeTier::Bronze => 10_000 * 1_000_000_000,    // 10,000 NJORD
            BridgeTier::Silver => 50_000 * 1_000_000_000,    // 50,000 NJORD
            BridgeTier::Gold => 200_000 * 1_000_000_000,     // 200,000 NJORD
            BridgeTier::Platinum => 500_000 * 1_000_000_000, // 500,000 NJORD
        }
    }

    /// Daily volume limit in USDC (smallest unit)
    pub fn daily_volume_limit(&self) -> u64 {
        match self {
            BridgeTier::Bronze => 10_000 * 1_000_000,     // $10,000
            BridgeTier::Silver => 100_000 * 1_000_000,    // $100,000
            BridgeTier::Gold => 1_000_000 * 1_000_000,    // $1,000,000
            BridgeTier::Platinum => u64::MAX,              // Unlimited
        }
    }

    /// Maximum fraud tolerance in basis points
    pub fn fraud_tolerance_bps(&self) -> u16 {
        match self {
            BridgeTier::Bronze => 200,   // 2%
            BridgeTier::Silver => 100,   // 1%
            BridgeTier::Gold => 50,      // 0.5%
            BridgeTier::Platinum => 25,  // 0.25%
        }
    }

    /// Bridge fee in basis points
    pub fn fee_bps(&self) -> u16 {
        100 // 1% for all tiers
    }
}

/// Bridge operator account
#[account]
pub struct Bridge {
    /// Bridge operator wallet
    pub operator: Pubkey,
    /// NJORD stake account
    pub stake_account: Pubkey,
    /// Amount staked
    pub staked_amount: u64,
    /// Current tier
    pub tier: BridgeTier,
    /// Status
    pub status: BridgeStatus,
    /// Region code (e.g., "US", "IN", "BR")
    pub region: [u8; 4],
    /// Total attributions processed
    pub total_attributions: u64,
    /// Total volume processed (USDC smallest unit)
    pub total_volume: u64,
    /// Today's volume (resets daily)
    pub daily_volume: u64,
    /// Last volume reset timestamp
    pub daily_volume_reset_at: i64,
    /// Fraud rate in basis points
    pub fraud_rate_bps: u16,
    /// Fraud count (attributions challenged and confirmed as fraud)
    pub fraud_count: u32,
    /// Reputation score (0-10000)
    pub reputation_score: u16,
    /// Total fees earned
    pub total_fees_earned: u64,
    /// Slashing count
    pub slashing_count: u32,
    /// Last slashing timestamp
    pub last_slashed_at: i64,
    /// Unbonding amount
    pub unbonding_amount: u64,
    /// Unbonding end timestamp
    pub unbonding_ends_at: i64,
    /// Registration timestamp
    pub registered_at: i64,
    /// Last active timestamp
    pub last_active_at: i64,
    /// Metadata URI
    pub metadata_uri: String,
    /// Bump seed
    pub bump: u8,
}

impl Bridge {
    pub const MAX_METADATA_URI_LEN: usize = 200;
    pub const UNBONDING_PERIOD: i64 = 7 * 24 * 60 * 60; // 7 days
    /// Attributions a bridge must have recorded before its fraud rate is
    /// enforced in `record_attribution`.
    pub const MIN_ATTRIBUTIONS_FOR_FRAUD_CHECK: u64 = 50;

    pub const LEN: usize = 8 +  // discriminator
        32 + // operator
        32 + // stake_account
        8 +  // staked_amount
        1 +  // tier
        1 +  // status
        4 +  // region
        8 +  // total_attributions
        8 +  // total_volume
        8 +  // daily_volume
        8 +  // daily_volume_reset_at
        2 +  // fraud_rate_bps
        4 +  // fraud_count
        2 +  // reputation_score
        8 +  // total_fees_earned
        4 +  // slashing_count
        8 +  // last_slashed_at
        8 +  // unbonding_amount
        8 +  // unbonding_ends_at
        8 +  // registered_at
        8 +  // last_active_at
        4 + Self::MAX_METADATA_URI_LEN + // metadata_uri
        1;   // bump

    /// Calculate tier based on stake
    pub fn calculate_tier(&self) -> BridgeTier {
        if self.staked_amount >= BridgeTier::Platinum.min_stake() {
            BridgeTier::Platinum
        } else if self.staked_amount >= BridgeTier::Gold.min_stake() {
            BridgeTier::Gold
        } else if self.staked_amount >= BridgeTier::Silver.min_stake() {
            BridgeTier::Silver
        } else {
            BridgeTier::Bronze
        }
    }

    /// Check if bridge can process volume
    pub fn can_process_volume(&self, amount: u64, current_time: i64) -> bool {
        if self.status != BridgeStatus::Active {
            return false;
        }

        // Reset daily volume if new day
        let daily_volume = if current_time - self.daily_volume_reset_at >= 24 * 60 * 60 {
            0
        } else {
            self.daily_volume
        };

        daily_volume.checked_add(amount).map_or(false, |new_volume| {
            new_volume <= self.tier.daily_volume_limit()
        })
    }

    /// Check if fraud tolerance is exceeded.
    ///
    /// Not enforced until the bridge has recorded
    /// `MIN_ATTRIBUTIONS_FOR_FRAUD_CHECK` attributions: with a small sample
    /// one confirmed fraud is a very high rate (1 of 3 is 33%).
    ///
    /// The rate is computed from `fraud_count` and `total_attributions`
    /// rather than read from `fraud_rate_bps`, which is only refreshed when a
    /// challenge is resolved and so does not fall as clean attributions are
    /// recorded.
    pub fn is_fraud_tolerance_exceeded(&self) -> bool {
        if self.total_attributions < Self::MIN_ATTRIBUTIONS_FOR_FRAUD_CHECK {
            return false;
        }
        // fraud_count / total_attributions > tolerance_bps / 10_000, without division.
        (self.fraud_count as u128) * 10_000
            > (self.tier.fraud_tolerance_bps() as u128) * (self.total_attributions as u128)
    }

    /// Calculate slash amount for fraud
    pub fn calculate_slash_amount(&self, fraud_value: u64) -> u64 {
        // 5% of fraud value, minimum 10 USDC equivalent
        let slash = fraud_value.checked_mul(500).unwrap_or(0) / 10_000;
        std::cmp::max(slash, 10 * 1_000_000) // 10 USDC minimum
    }
}

/// Bridge stake account
#[account]
pub struct BridgeStake {
    /// Bridge account
    pub bridge: Pubkey,
    /// NJORD token account
    pub token_account: Pubkey,
    /// Amount staked
    pub amount: u64,
    /// Unbonding amount
    pub unbonding_amount: u64,
    /// Unbonding end timestamp
    pub unbonding_ends_at: i64,
    /// Bump seed
    pub bump: u8,
}

impl BridgeStake {
    pub const LEN: usize = 8 +  // discriminator
        32 + // bridge
        32 + // token_account
        8 +  // amount
        8 +  // unbonding_amount
        8 +  // unbonding_ends_at
        1;   // bump
}

#[cfg(test)]
mod tests {
    use super::*;

    const DAY: i64 = 24 * 60 * 60;

    fn bridge(tier: BridgeTier, total_attributions: u64, fraud_count: u32) -> Bridge {
        Bridge {
            operator: Pubkey::default(),
            stake_account: Pubkey::default(),
            staked_amount: tier.min_stake(),
            tier,
            status: BridgeStatus::Active,
            region: *b"US\0\0",
            total_attributions,
            total_volume: 0,
            daily_volume: 0,
            daily_volume_reset_at: 0,
            fraud_rate_bps: 0,
            fraud_count,
            reputation_score: 0,
            total_fees_earned: 0,
            slashing_count: 0,
            last_slashed_at: 0,
            unbonding_amount: 0,
            unbonding_ends_at: 0,
            registered_at: 0,
            last_active_at: 0,
            metadata_uri: String::new(),
            bump: 0,
        }
    }

    #[test]
    fn fraud_tolerance_per_tier_at_and_above_limit() {
        // 10,000 attributions: tolerance_bps frauds is exactly at the limit.
        for (tier, at_limit) in [
            (BridgeTier::Bronze, 200),
            (BridgeTier::Silver, 100),
            (BridgeTier::Gold, 50),
            (BridgeTier::Platinum, 25),
        ] {
            assert!(
                !bridge(tier, 10_000, 0).is_fraud_tolerance_exceeded(),
                "{tier:?}"
            );
            assert!(
                !bridge(tier, 10_000, at_limit).is_fraud_tolerance_exceeded(),
                "{tier:?}"
            );
            assert!(
                bridge(tier, 10_000, at_limit + 1).is_fraud_tolerance_exceeded(),
                "{tier:?}"
            );
        }
    }

    #[test]
    fn fraud_tolerance_waits_for_minimum_sample() {
        let min = Bridge::MIN_ATTRIBUTIONS_FOR_FRAUD_CHECK;
        // One fraud out of three is 33%, but the sample is too small.
        assert!(!bridge(BridgeTier::Bronze, 3, 1).is_fraud_tolerance_exceeded());
        assert!(!bridge(BridgeTier::Bronze, min - 1, 10).is_fraud_tolerance_exceeded());
        assert!(bridge(BridgeTier::Bronze, min, 10).is_fraud_tolerance_exceeded());
    }

    #[test]
    fn fraud_tolerance_ignores_stale_stored_rate() {
        // fraud_rate_bps was last set when the bridge had few attributions.
        let mut b = bridge(BridgeTier::Bronze, 1_000, 1);
        b.fraud_rate_bps = 3_333;
        assert!(!b.is_fraud_tolerance_exceeded());
    }

    #[test]
    fn can_process_volume_within_and_over_daily_limit() {
        let limit = BridgeTier::Bronze.daily_volume_limit();
        let mut b = bridge(BridgeTier::Bronze, 0, 0);
        b.daily_volume_reset_at = 1_000;
        b.daily_volume = limit - 10;
        assert!(b.can_process_volume(10, 1_000 + DAY - 1));
        assert!(!b.can_process_volume(11, 1_000 + DAY - 1));
    }

    #[test]
    fn can_process_volume_resets_after_24_hours() {
        let limit = BridgeTier::Bronze.daily_volume_limit();
        let mut b = bridge(BridgeTier::Bronze, 0, 0);
        b.daily_volume_reset_at = 1_000;
        b.daily_volume = limit;
        assert!(!b.can_process_volume(1, 1_000 + DAY - 1));
        assert!(b.can_process_volume(limit, 1_000 + DAY));
        assert!(!b.can_process_volume(limit + 1, 1_000 + DAY));
    }

    #[test]
    fn can_process_volume_requires_active_status() {
        let mut b = bridge(BridgeTier::Bronze, 0, 0);
        b.status = BridgeStatus::Suspended;
        assert!(!b.can_process_volume(1, 0));
    }

    #[test]
    fn platinum_volume_is_unlimited_but_does_not_overflow() {
        let mut b = bridge(BridgeTier::Platinum, 0, 0);
        b.daily_volume = u64::MAX;
        assert!(b.can_process_volume(0, 0));
        assert!(!b.can_process_volume(1, 0));
    }
}
