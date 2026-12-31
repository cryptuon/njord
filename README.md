<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.svg">
    <img src=".github/assets/banner-light.svg" alt="Njord: pay-per-verified-action USDC escrow on Solana" width="100%">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/cryptuon/njord/actions/workflows/ci.yml"><img src="https://github.com/cryptuon/njord/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/status-devnet_alpha-orange" alt="Status: devnet alpha">
  <img src="https://img.shields.io/badge/token-none-lightgrey" alt="Token: none">
  <a href="https://github.com/cryptuon/njord/issues?q=is%3Aopen+label%3A%22good+first+issue%22"><img src="https://img.shields.io/github/issues/cryptuon/njord/good%20first%20issue?label=good%20first%20issues" alt="Good first issues"></a>
  <a href="https://github.com/cryptuon/njord/discussions"><img src="https://img.shields.io/github/discussions/cryptuon/njord" alt="Discussions"></a>
  <a href="https://explorer.solana.com/address/Hm5WfS2KL4UPaUqVJ3vadCuPMCftw2oybqvpDr7fn9Hv?cluster=devnet"><img src="https://img.shields.io/badge/Solana-devnet-9945FF?logo=solana&logoColor=white" alt="Solana devnet"></a>
</p>

<p align="center">
  <a href="https://docs.cryptuon.com/njord/">Docs</a> ·
  <a href="https://njord.cryptuon.com/">Website</a> ·
  <a href="https://github.com/orgs/cryptuon/projects/1">Roadmap board</a> ·
  <a href="https://github.com/cryptuon/njord/discussions">Discussions</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="https://github.com/cryptuon/talent">Talent hub</a>
</p>

---

## What and why

Njord is a Solana (Anchor) program for **paying per verified action**. A funder deposits USDC into a campaign escrow;
when a verified action is recorded on-chain, the program computes the commission and fees and holds the payout for
the campaign's hold period (0 to 7 days, depending on the affiliate's tier). After that, anyone can call
`settle_attribution` and the escrow pays the earner's wallet directly, with no invoice and no person approving each
transfer. The first use case is affiliate marketing; the same primitive (escrow + verified action + automatic
settlement) is the payment leg that agents and backends need for pay-per-action work, which is on the
[roadmap](ROADMAP.md), not live.

**Devnet only and unaudited. Do not use it with real funds.**

<p align="center"><img src=".github/assets/terminal.svg" alt="Terminal session: @njord/sdk and @njord/bridge-sdk unit tests passing offline" width="860"></p>

## Status (December 2026)

| Part | State |
|------|-------|
| Anchor program (`programs/njord`) | Builds; deployed to **devnet only**. Not audited. Campaign, affiliate, attribution, bridge, challenge and governance instructions exist. |
| `@njord/sdk` | PDA helpers and account reads work. **No transaction builders yet** ([#1](https://github.com/cryptuon/njord/issues/1)). |
| `@njord/react` | Read hooks work; write hooks (create/fund campaign, register, stake) throw `NotImplementedError` until #1 lands. |
| `@njord/bridge-sdk` | Stripe/Razorpay webhook handling works; submitting attributions on-chain is **still a mock** ([#2](https://github.com/cryptuon/njord/issues/2)). |
| `@njord/indexer` | Decodes Anchor events using the IDL exported by `@njord/sdk`. |
| Token, mainnet | No token: the earlier NJORD token design has been withdrawn ([notice](documentation/docs/tokenomics.md)). Mainnet is not launched and needs community consensus. |

**Token:** none exists. The draft token code in this repo is not deployed to mainnet (the program runs on devnet only) and has no value. Whether Njord ever has a token is for the community to decide by consensus; any token would be earned, never sold.

## How it works

The escrow flow, as implemented in [`programs/njord/src/instructions/`](programs/njord/src/instructions). Dashed
arrows are parts that are mocked or not wired up yet.

```mermaid
sequenceDiagram
    participant Company
    participant Program as Njord program (programs/njord)
    participant Escrow as Campaign escrow (USDC token account PDA)
    participant Bridge as Bridge operator (packages/bridge-sdk)
    participant Affiliate
    participant Anyone as Anyone (cranker)

    Company->>Program: create_campaign
    Company->>Escrow: fund_campaign (USDC deposit)
    Affiliate->>Program: create_affiliate_profile, join_campaign
    Note over Bridge: Customer pays via Stripe or Razorpay, webhook verified
    Bridge-->>Program: record_attribution (on-chain submission is a mock today, issue 2)
    Program->>Program: compute commission and fees, set settles_at = now + hold period
    Note over Program: Hold period 0 to 7 days by affiliate tier
    opt Disputed attribution
        Company->>Program: create_challenge (bonded)
        Bridge->>Program: submit_counter_evidence
        Program->>Program: resolve_challenge (protocol authority signs)
    end
    Anyone->>Program: settle_attribution (after settles_at)
    Escrow->>Affiliate: net commission in USDC
```

If a challenge remains open at its resolution deadline, anyone can call `expire_challenge`.
The challenger gets the full bond back and neither party incurs a penalty. The attribution
returns to `Pending` with its original commission and can settle once its original hold period ends.

The protocol and bridge fees are recorded on the attribution and the bridge account at settlement; only the net
commission is transferred out of the escrow in `settle_attribution`. `@njord/indexer` listens to program logs and
serves GraphQL, and `apps/dashboard` reads accounts through `@njord/sdk`.

The bridge uses `deriveAttributionNonce(provider, eventId)` from `@njord/sdk` to derive a 16-byte nonce from
the provider and payment object ID. Retries target the same attribution account within a campaign. If submission
reports that the account is already in use, the bridge returns `{ success: true, alreadyRecorded: true }` without
counting another attribution. The current mock does not check on-chain accounts.

The program emits Anchor events for campaign creation and funding, affiliate registration, bridge
registration, attribution recording and settlement, and challenge creation and resolution. Use
`NJORD_IDL` from `@njord/sdk` to decode logs from a deployment of this version. Attribution events
contain the customer hash only.

## Features

| Feature | Status | Where |
|---------|--------|-------|
| Campaign creation, funding, pause/resume/end, withdrawal of remaining funds | ✅ | [`campaign.rs`](programs/njord/src/instructions/campaign.rs) |
| Affiliate profiles, joining and approval, tiered hold periods | ✅ | [`affiliate.rs`](programs/njord/src/instructions/affiliate.rs) |
| Attribution recording with bridge fraud-tolerance check, settlement after hold period | ✅ | [`attribution.rs`](programs/njord/src/instructions/attribution.rs) |
| Bridge registration, bonding, slashing | ✅ | [`bridge.rs`](programs/njord/src/instructions/bridge.rs) |
| Bonded challenges against attributions | ✅ | [`challenge.rs`](programs/njord/src/instructions/challenge.rs) |
| Governance instructions (draft; tied to the withdrawn token design, not in use) | 🚧 | [`governance.rs`](programs/njord/src/instructions/governance.rs) |
| SDK: PDA helpers, account reads, `hashCustomerId` | ✅ | [`packages/sdk`](packages/sdk) |
| SDK transaction builders and React write hooks | 🚧 | [#1](https://github.com/cryptuon/njord/issues/1) |
| Bridge SDK: Stripe/Razorpay webhooks | ✅ | [`packages/bridge-sdk`](packages/bridge-sdk) |
| Bridge SDK: on-chain attribution submission | 🚧 | [#2](https://github.com/cryptuon/njord/issues/2) |
| Indexer with GraphQL API | 🚧 | [`packages/indexer`](packages/indexer) |
| Anchor integration tests in CI | 📋 | [#4](https://github.com/cryptuon/njord/issues/4) |
| Agent-native pay-per-action API, x402 adapter, budget guardrails | 📋 | [ROADMAP.md](ROADMAP.md) |
| Mainnet deployment (needs audit and community consensus) | 📋 | [ROADMAP.md](ROADMAP.md) |

## Quick start

Prerequisites: Node 22, pnpm 9.15.0 (from `packageManager`), and for the program Rust stable, Agave/Solana CLI 2.3.x
and Anchor 0.32.1. These commands mirror [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

```bash
git clone https://github.com/cryptuon/njord.git
cd njord
pnpm install --frozen-lockfile
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test        # 225 TypeScript unit tests, no network needed
pnpm build
anchor build     # Anchor 0.32.1, Agave 2.3.x; writes target/idl/njord.json
```

`anchor test` runs `tests/njord.ts` on a local validator but is not in CI yet (#4). Never point tests, deploys or
scripts at mainnet or a real wallet; use `solana-test-validator` or devnet with a throwaway keypair. See
[AGENTS.md](AGENTS.md) for the exact commands and conventions, and the
[Developer Guide](njord-docs/docs/getting_started.md) for setup and deployment detail.

## Project layout

```
programs/njord/     Anchor program: instructions/, state/, errors.rs
packages/sdk/       @njord/sdk: PDA helpers, account reads, IDL
packages/react/     @njord/react: React context, hooks, store
packages/bridge-sdk/ @njord/bridge-sdk: bridge operator server, webhooks, CLI
packages/indexer/   @njord/indexer: log listener, Postgres, GraphQL
apps/dashboard/     Vue + Vite dashboard
apps/website/       Astro marketing site
tools/fraud-detection/ Python fraud scorer (not wired into CI)
tests/              Anchor integration tests (tests/njord.ts)
scripts/            Protocol initialisation script
documentation/      MkDocs site (docs.cryptuon.com/njord)
njord-docs/         Older developer docs
```

## Contributing

Njord is a good place to start on Solana: there is real program code, a TypeScript SDK with tests, and clearly
scoped gaps.

- Start with a [good first issue](https://github.com/cryptuon/njord/issues?q=is%3Aopen+label%3A%22good+first+issue%22) or an [`agent-ready`](https://github.com/cryptuon/njord/issues?q=is%3Aopen+label%3Aagent-ready) issue (each names the files and "Done when" criteria).
- See all open work on the [roadmap board](https://github.com/orgs/cryptuon/projects/1) and ask questions in [Discussions](https://github.com/cryptuon/njord/discussions).
- Read [AGENTS.md](AGENTS.md) (commands, layout, conventions) and [CONTRIBUTING.md](CONTRIBUTING.md) (PR flow).
- Looking for collaborators or paid work across Cryptuon projects? See the [talent hub](https://github.com/cryptuon/talent).

Report security findings as public issues with the `security` label; when a finding must stay private, use [GitHub private vulnerability reporting](https://github.com/cryptuon/njord/security/advisories/new) or email contact@cryptuon.com. See [SECURITY.md](SECURITY.md).

Cryptuon Research is community-driven, with no company behind it; mainnet launches and any token happen only by
community consensus (see the [charter](https://github.com/cryptuon/.github/blob/main/CHARTER.md)).

## Contributors

Thanks to everyone who has contributed. Pick an issue labelled [`good first issue`](https://github.com/cryptuon/njord/issues?q=is%3Aopen+label%3A%22good+first+issue%22)
or browse the [roadmap board](https://github.com/orgs/cryptuon/projects/1) to join them.

[![Contributors](https://contrib.rocks/image?repo=cryptuon/njord)](https://github.com/cryptuon/njord/graphs/contributors)

See the [org-wide contributors wall](https://github.com/cryptuon/.github/blob/main/CONTRIBUTORS.md).

---

## Reference

### Why this matters for the agent economy

Strip Njord down to its core and you get **escrow + verified action + automatic settlement**, the payment leg
autonomous software needs. As the "AI agent economy" takes shape (the x402 / HTTP-402 pattern, stablecoin rails),
agents and backends increasingly need to **pay per action, per conversion, or per API call without a person approving
each transfer**: a funded budget an agent can't overspend, payment triggered by a verified event
(`record_attribution` then payout), and settlement by a program rather than a person. "Affiliate" becomes "agent";
"conversion" becomes "completed action".

To be clear about scope: the **shipped product today is human affiliate marketing on devnet**. The agent-native
`pay-per-action` API, x402 adapter, and programmatic budget guardrails are on the [roadmap](ROADMAP.md), not yet live.

### The problem with affiliate marketing today

- **Slow payments**: affiliates wait 30 to 90 days to get paid
- **Opaque tracking**: proprietary dashboards with no way to verify numbers
- **High fees**: networks take 15 to 30% of every commission
- **Fraud with no accountability**: bad actors thrive, honest participants suffer
- **Regional gatekeeping**: KYC-heavy platforms lock out global talent

### Who it is for

- **Campaign owners:** pay only for verified results; on-chain escrow protects the budget; bonded challenges for disputed attributions; indexer and dashboard for campaign analytics (in progress).
- **Affiliates:** commissions after a 0 to 7 day hold, not months; build reputation to unlock shorter holds; no platform lock-in; earn in USDC or withdraw to a bank via a bridge.
- **Bridge operators:** earn the bridge fee plus your fiat spread on transactions you process; post an operator bond for higher volume tiers (a design idea; the bond earns no return); run infrastructure in any region; Bridge SDK and Docker setup (on-chain submission still in progress, [#2](https://github.com/cryptuon/njord/issues/2)).

### What you can build on Njord

| Use case | Who funds | What triggers payout |
|----------|-----------|----------------------|
| **Affiliate marketing** *(devnet today)* | A company | A verified purchase or signup attributed to an affiliate |
| **Pay-per-conversion referrals** | A SaaS company | A verified paid conversion |
| **Bounties and task rewards** | A DAO or company | A verified completed task |
| **Autonomous agents paying for actions** *(roadmap)* | An agent operator | An agent reports a completed action against a pre-funded budget |
| **Agent-to-agent settlement** *(roadmap)* | One agent's budget | Another agent completes a requested action (x402-style) |

The escrow, attribution, and payout instructions are the same across all of these; the difference is only *who*
funds the budget and *what* counts as a verified action.

### Compared with traditional affiliate networks

| | Traditional networks | Njord |
|---|---|---|
| **Payment speed** | 30 to 90 days | Hold period of 0 to 7 days by tier, then an on-chain transfer |
| **Transparency** | Proprietary dashboards | On-chain records |
| **Platform fee** | 15 to 30% | 2.5% protocol + 1% bridge (reference config) |
| **Fraud handling** | Manual review, weeks | Bridge-supplied fraud scores + bonded challenges |
| **Global access** | Regional, KYC-heavy | Permissionless + optional bridge KYC |
| **Trust model** | "Trust the network" | On-chain escrow; attributions reported by bonded bridge operators |
| **Settlement** | Bank transfers | Direct USDC to wallet |

### Parameters

| Parameter | Value |
|--------|-------|
| Hold period before payout | **0 to 7 days** (by affiliate tier, or per campaign) |
| Protocol fee | **2.5%** (set at initialization; reference config) |
| Bridge fee | **1%** (all tiers) |
| Affiliate tiers | **4** (New, Verified, Trusted, Elite) |
| Bridge tiers | **4** (Bronze, Silver, Gold, Platinum) |

Solana transaction latency and fees apply to each step. We have not yet published a reproducible end-to-end
measurement for Njord; see [#11](https://github.com/cryptuon/njord/issues/11).

### Packages

| Package | Description |
|---------|-------------|
| [`@njord/sdk`](packages/sdk) | Core TypeScript SDK for protocol interaction |
| [`@njord/react`](packages/react) | React hooks and components for frontend apps |
| [`@njord/bridge-sdk`](packages/bridge-sdk) | SDK for building bridge operator services |
| [`@njord/indexer`](packages/indexer) | Event indexer with GraphQL API |

The packages are not published to npm.

### Deployment

| Network | Program ID | Status |
|---------|-----------|--------|
| **Devnet** | [`Hm5WfS2KL4UPaUqVJ3vadCuPMCftw2oybqvpDr7fn9Hv`](https://explorer.solana.com/address/Hm5WfS2KL4UPaUqVJ3vadCuPMCftw2oybqvpDr7fn9Hv?cluster=devnet) | Live |
| **Mainnet** | `Hm5WfS2KL4UPaUqVJ3vadCuPMCftw2oybqvpDr7fn9Hv` (reserved) | Not launched; needs an audit and community consensus |

### Documentation

| I want to... | Go here |
|-------------|---------|
| Explore the network | [Dashboard](https://njord.cryptuon.com) |
| See where Njord is headed | [Roadmap](ROADMAP.md) |
| Read the full documentation | [Documentation](documentation/docs/index.md) |
| Understand how it works | [How it works](documentation/docs/how-it-works.md) |
| Start as an affiliate | [For affiliates](documentation/docs/for-affiliates.md) |
| Launch a campaign | [For companies](documentation/docs/for-companies.md) |
| Run a bridge | [For bridge operators](documentation/docs/for-bridge-operators.md) |
| Token status | [Token design withdrawn](documentation/docs/tokenomics.md) |

---

## Part of Cryptuon Research

Part of [Cryptuon Research](https://www.cryptuon.com): `njord` is one of [20 open-source blockchain-infrastructure projects](https://www.cryptuon.com/projects).

**Related projects:** [Mentat](https://mentat.cryptuon.com/) · [Moby Market](https://mobymarket.cryptuon.com/) · [Sarpoy](https://sarpoy.cryptuon.com/)

Docs: [docs.cryptuon.com/njord](https://docs.cryptuon.com/njord/) · Contact: [contact@cryptuon.com](mailto:contact@cryptuon.com)

Licensed under [MIT](LICENSE).
