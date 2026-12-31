# Changelog

All notable changes to the Njord Protocol will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- The NJORD token design is withdrawn; docs describe what the program does instead of unmeasured settlement times.
- `blake3` is pinned to 1.8.2 so the SBF toolchain can build the program.
- `@njord/react` write hooks without SDK support fail with a clear error.

### Fixed

- The program emits Anchor events and `@njord/indexer` decodes them with the generated IDL, exported as `NJORD_IDL` from `@njord/sdk` (#5).
- `record_attribution` enforces the bridge fraud tolerance (#37).
- `@njord/bridge-sdk` and `@njord/indexer` type-check and build.
- Anyone can call `expire_challenge` once a challenge passes its resolution deadline unresolved; the challenger gets the bond back and the attribution returns to `Pending` (#17).

### Security

- `@njord/bridge-sdk` verifies Stripe and Razorpay webhook signatures over the raw request body, so correctly signed webhooks with non-canonical JSON are no longer rejected (#6).
- Repeated `withdraw_campaign_funds` calls can no longer drain a campaign's escrow.
- `resolve_challenge` requires the protocol authority's signature.
- `@njord/bridge-sdk` verifies Razorpay payment signatures with the key secret.
- `@njord/sdk` hashes customer identifiers with SHA-256 instead of XOR folding.
- `@njord/indexer` clamps GraphQL `limit` and `offset` and paginates `dailyStats`, `Attribution.challenges` and `Affiliate.registrations`, so one query can no longer request every row (#24).

### Planned

- Mainnet deployment (pending audit)
- No token is planned: the earlier NJORD token design has been withdrawn, and any token is for the community to decide by consensus
- Multi-sig treasury setup
- Additional bridge operator features
- Enhanced fraud detection ML models

## [0.1.0] - 2025-01-09

### Added

- **Devnet Deployment**: First public deployment to Solana Devnet
  - Program ID: `Hm5WfS2KL4UPaUqVJ3vadCuPMCftw2oybqvpDr7fn9Hv`
  - Explorer: https://explorer.solana.com/address/Hm5WfS2KL4UPaUqVJ3vadCuPMCftw2oybqvpDr7fn9Hv?cluster=devnet

- **Core Protocol Features**:
  - Protocol initialization with configurable fees
  - Campaign creation with flexible commission types
  - Affiliate profile management with tiered trust system
  - Attribution recording with fraud protection
  - Challenge system for dispute resolution
  - Bridge operator staking and management
  - DAO governance with voting escrow

- **SDK Packages**:
  - `@njord/sdk`: Core TypeScript SDK with PDA derivation and account fetching
  - `@njord/react`: React hooks and context providers
  - `@njord/bridge-sdk`: Bridge operator service SDK
  - `@njord/indexer`: PostgreSQL indexer with GraphQL API

- **Developer Tools**:
  - Deployment scripts (`init:devnet`, `init:mainnet`)
  - GitHub Actions workflows for CI/CD
  - Mainnet deployment workflow with multi-approval gates
  - Comprehensive test suite (219 tests passing)

- **Documentation**:
  - Deployment guide (`docs/DEPLOYMENT.md`)
  - Architecture documentation
  - SDK usage examples

### Infrastructure

- Anchor framework v0.32.1
- Solana platform-tools v1.52 (supports Rust edition 2024)
- TypeScript SDK with full type safety
- Monorepo structure with pnpm workspaces

### Security

- Implemented `init-if-needed` pattern with proper re-initialization protection
- Added comprehensive account validation with Anchor constraints
- Challenge bond system for fraud deterrence
- Tiered hold periods based on affiliate reputation
