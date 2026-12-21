<p align="center">
  <img src="assets/banner.png" alt="Njord Protocol" width="100%" />
</p>

<h1 align="center">Njord Protocol</h1>

<h3 align="center"><em>Pay-per-verified-action USDC escrow on Solana (Anchor), built for affiliate marketing. Devnet only, unaudited.</em></h3>

<p align="center">
  <a href="https://explorer.solana.com/address/Hm5WfS2KL4UPaUqVJ3vadCuPMCftw2oybqvpDr7fn9Hv?cluster=devnet"><img src="https://img.shields.io/badge/Solana-Devnet%20Live-blueviolet?logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzOTcuNyAzMTEuNyI+PHBhdGggZD0iTTY0LjYgMjM3LjlhMTIuMiAxMi4yIDAgMCAxIDguNi0zLjZoMzA5LjVhNi4xIDYuMSAwIDAgMSA0LjMgMTAuNGwtNTggNTguNGExMi4yIDEyLjIgMCAwIDEtOC42IDMuNkg0LjlhNi4xIDYuMSAwIDAgMS00LjMtMTAuNHoiIGZpbGw9IiNmZmYiLz48cGF0aCBkPSJNNjQuNiA4LjhhMTIuNiAxMi42IDAgMCAxIDguNi0zLjZoMzA5LjVhNi4xIDYuMSAwIDAgMSA0LjMgMTAuNGwtNTggNTguNGExMi4yIDEyLjIgMCAwIDEtOC42IDMuNkg0LjlBNi4xIDYuMSAwIDAgMSAuNiA2Ny4ybDU4LTU4LjR6IiBmaWxsPSIjZmZmIi8+PHBhdGggZD0iTTMzMy4xIDEyMC4xYTEyLjIgMTIuMiAwIDAgMC04LjYtMy42SDEzLjlhNi4xIDYuMSAwIDAgMC00LjMgMTAuNGw1OCA1OC40YTEyLjIgMTIuMiAwIDAgMCA4LjYgMy42aDMxMC42YTYuMSA2LjEgMCAwIDAgNC4zLTEwLjR6IiBmaWxsPSIjZmZmIi8+PC9zdmc+" alt="Solana Devnet" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-green.svg" alt="License: MIT" /></a>
  <a href="https://njord.cryptuon.com"><img src="https://img.shields.io/badge/Dashboard-Live-00c9c7" alt="Dashboard" /></a>
  <img src="https://img.shields.io/badge/TypeScript-SDK-blue?logo=typescript" alt="TypeScript SDK" />
  <img src="https://img.shields.io/badge/Anchor-0.32.1-orange" alt="Anchor" />
</p>

<p align="center">
  <strong><a href="https://njord.cryptuon.com/">🌐 Site</a> · <a href="https://docs.cryptuon.com/njord/">📚 Docs</a> · <a href="https://github.com/cryptuon">🔬 Cryptuon Research</a></strong>
</p>

---

Njord is an on-chain protocol on **Solana** for **paying per verified action**. A funder deposits USDC into a campaign escrow; when a verified action is recorded on-chain, the program calculates the commission and fees and holds it for the campaign's hold period (0 to 7 days, depending on the affiliate's tier). After that, anyone can call `settle_attribution` and the escrow pays the earner's wallet directly. No invoice and no human approving each transfer.

Today that primitive powers **decentralized affiliate marketing**: companies fund campaigns, affiliates earn commissions settled in seconds, and independent bridge operators bring the whole world in through fiat on/off ramps.

**Payouts after a hold period measured in days, not NET-90. Every attribution and payout is an on-chain record.**

---

## Why this matters for the agent economy

Strip Njord down to its core and you get **escrow + verified action + automatic settlement** — the exact payment leg autonomous software needs in 2026. As the "AI agent economy" takes shape (the x402 / HTTP-402 pattern, stablecoin rails, sub-second settlement), agents and backends increasingly need to **pay per action, per conversion, or per API call without a person approving each transfer**.

That is what Njord's escrow does. A funded budget an agent can't overspend, payment triggered by a verified event (`record_attribution` → payout), and settlement by a program rather than a person. "Affiliate" becomes "agent"; "conversion" becomes "completed action"; the same machinery settles it.

To be clear about scope: the **shipped product today is human affiliate marketing on devnet**. The agent-native `pay-per-action` API, x402 adapter, and programmatic budget guardrails are on the [roadmap](ROADMAP.md), not yet live. We build in the open and flag what's real versus planned.


### Current status (December 2026)

| Part | State |
|------|-------|
| Anchor program (`programs/njord`) | Builds; deployed to **devnet only**. Not audited. Campaign, affiliate, attribution, bridge, challenge and governance instructions exist. |
| `@njord/sdk` | PDA helpers and account reads work. **No transaction builders yet** ([#1](https://github.com/cryptuon/njord/issues/1)). |
| `@njord/react` | Read hooks work; write hooks (create/fund campaign, register, stake) throw `NotImplementedError` until #1 lands. |
| `@njord/bridge-sdk` | Stripe/Razorpay webhook handling works; submitting attributions on-chain is **still a mock** ([#2](https://github.com/cryptuon/njord/issues/2)). |
| `@njord/indexer` | Builds; the program does not emit Anchor events yet, so event indexing is incomplete. |
| Token, mainnet | No token: the earlier NJORD token design has been withdrawn ([notice](documentation/docs/tokenomics.md)). Mainnet is not launched and needs community consensus. |

**Token:** none exists. The draft token code in this repo is not deployed to mainnet (the program runs on devnet only) and has no value. Whether Njord ever has a token is for the community to decide by consensus; any token would be earned, never sold.

---

## The Problem with Affiliate Marketing Today

- **Slow payments** — Affiliates wait 30–90 days to get paid
- **Opaque tracking** — Proprietary dashboards with no way to verify numbers
- **High fees** — Networks take 15–30% of every commission
- **Fraud with no accountability** — Bad actors thrive, honest participants suffer
- **Regional gatekeeping** — KYC-heavy platforms lock out global talent

---

## How Njord Works

```mermaid
sequenceDiagram
    participant Company
    participant Njord as ⛓️ Njord Protocol
    participant Affiliate
    participant Customer
    participant Bridge as 🌐 Bridge

    Company->>Njord: Create campaign & fund escrow
    Affiliate->>Njord: Join campaign
    Affiliate->>Customer: Share tracking link
    Customer->>Bridge: Complete purchase
    Bridge->>Njord: Record attribution on Solana
    Njord->>Affiliate: Commission released after the hold period
```

---

## Who Is Njord For?

<table>
<tr>
<td width="33%" valign="top">

### For Campaign Owners

- Pay **only for verified results**
- On-chain escrow protects your budget
- Bonded challenge system for disputed attributions
- Indexer and dashboard for campaign analytics (in progress)

</td>
<td width="33%" valign="top">

### For Affiliates

- Commissions after a **0 to 7 day hold**, not months
- Build reputation → unlock faster payouts
- No middlemen, no platform lock-in
- Browse campaigns & generate links instantly
- Earn in USDC or withdraw to bank via bridge

</td>
<td width="33%" valign="top">

### For Bridge Operators

- **Earn fees on every transaction** you process
- Post an operator bond for higher volume tiers (a design idea; the bond earns no return)
- Revenue from the bridge fee plus your fiat spread
- Run infrastructure in any region
- Bridge SDK and Docker setup (on-chain submission still in progress, see [#2](https://github.com/cryptuon/njord/issues/2))

</td>
</tr>
</table>

---

## What you can build on Njord

Njord is a general **pay-per-verified-action** settlement layer. Some of what that enables:

| Use case | Who funds | What triggers payout |
|----------|-----------|----------------------|
| **Affiliate marketing** *(live today)* | A company | A verified purchase or signup attributed to an affiliate |
| **Pay-per-conversion referrals** | A SaaS company | A verified paid conversion |
| **Bounties & task rewards** | A DAO or company | A verified completed task |
| **Autonomous agents paying for actions** *(roadmap)* | An agent operator | An agent reports a completed action against a pre-funded budget — pay-per-call, pay-per-result |
| **Agent-to-agent settlement** *(roadmap)* | One agent's budget | Another agent completes a requested action (x402-style) |

The escrow, attribution, and payout instructions are the same across all of these — the difference is only *who* funds the budget and *what* counts as a verified action.

---

## Why Njord?

| | Traditional Networks | Njord Protocol |
|---|---|---|
| **Payment Speed** | 30–90 days | Hold period of 0 to 7 days by tier, then an on-chain transfer |
| **Transparency** | Proprietary dashboards | On-chain, fully auditable |
| **Platform Fee** | 15–30% | 2.5% protocol + 1% bridge |
| **Fraud Handling** | Manual review, weeks | Bridge-supplied fraud scores + bonded challenges |
| **Global Access** | Regional, KYC-heavy | Permissionless + optional bridge KYC |
| **Trust Model** | "Trust the network" | On-chain escrow; attributions reported by staked bridge operators |
| **Settlement** | Bank transfers | Direct USDC to wallet |

---

## Key Numbers

| Metric | Value |
|--------|-------|
| Hold period before payout | **0 to 7 days** (by affiliate tier, or per campaign) |
| Protocol fee | **2.5%** (set at initialization; reference config) |
| Bridge fee | **1%** (all tiers) |

Solana transaction latency and fees apply to each step. We have not yet published a reproducible end-to-end measurement for Njord; see [#11](https://github.com/cryptuon/njord/issues/11).
| Affiliate tiers | **4** (New → Verified → Trusted → Elite) |
| Bridge tiers | **4** (Bronze → Silver → Gold → Platinum) |

---

## Ecosystem

```mermaid
flowchart LR
    Companies["🏢 Companies"] --> Contracts["⛓️ Njord Smart Contracts"]
    Affiliates["📢 Affiliates"] --> Contracts
    Bridges["🌐 Bridge Operators"] --> Contracts
    Contracts --> Escrow["💰 Escrow & Payouts"]
    Contracts --> Fraud["🛡️ Fraud Detection"]
    Contracts --> Gov["🗳️ Governance"]
```

The earlier NJORD token design has been withdrawn; see [Token design (withdrawn)](documentation/docs/tokenomics.md). Whether Njord ever has a token is for the Cryptuon Research community to decide by consensus.

---

## Get Started

| I want to... | Go here |
|-------------|---------|
| Explore the network | [**Dashboard** →](https://njord.cryptuon.com) |
| See where Njord is headed | [**Roadmap** →](ROADMAP.md) |
| Read the full documentation | [**Documentation** →](documentation/docs/index.md) |
| Understand how it works | [How It Works →](documentation/docs/how-it-works.md) |
| Start as an affiliate | [For Affiliates →](documentation/docs/for-affiliates.md) |
| Launch a campaign | [For Companies →](documentation/docs/for-companies.md) |
| Run a bridge | [For Bridge Operators →](documentation/docs/for-bridge-operators.md) |
| Token status | [Token design withdrawn →](documentation/docs/tokenomics.md) |

---

## Packages

| Package | Description |
|---------|-------------|
| [`@njord/sdk`](packages/sdk) | Core TypeScript SDK for protocol interaction |
| [`@njord/react`](packages/react) | React hooks and components for frontend apps |
| [`@njord/bridge-sdk`](packages/bridge-sdk) | SDK for building bridge operator services |
| [`@njord/indexer`](packages/indexer) | Event indexer with GraphQL API |

---

## Deployment

| Network | Program ID | Status |
|---------|-----------|--------|
| **Devnet** | [`Hm5WfS2KL4UPaUqVJ3vadCuPMCftw2oybqvpDr7fn9Hv`](https://explorer.solana.com/address/Hm5WfS2KL4UPaUqVJ3vadCuPMCftw2oybqvpDr7fn9Hv?cluster=devnet) | Live |
| **Mainnet** | `Hm5WfS2KL4UPaUqVJ3vadCuPMCftw2oybqvpDr7fn9Hv` | Pending |

---

## Quick Start (Developers)

```bash
git clone https://github.com/cryptuon/njord.git
cd njord
pnpm install --frozen-lockfile
pnpm test        # 225 TypeScript unit tests, no network needed
pnpm build
anchor build     # Anchor 0.32.1, Agave 2.3.x
```

See [AGENTS.md](AGENTS.md) for the exact commands CI runs.

For detailed setup, deployment, and API documentation, see the [Developer Guide](njord-docs/docs/getting_started.md).

---

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md), pick an issue from the [roadmap board](https://github.com/orgs/cryptuon/projects/1), and ask questions in [Discussions](https://github.com/cryptuon/njord/discussions).

Report security findings as public issues with the `security` label; when a finding must stay private, use [GitHub private vulnerability reporting](https://github.com/cryptuon/njord/security/advisories/new) or email contact@cryptuon.com. See [SECURITY.md](SECURITY.md).

## Contributors

Thanks to everyone who has contributed. Pick an issue labelled [`good first issue`](https://github.com/cryptuon/njord/issues?q=is%3Aopen+label%3A%22good+first+issue%22)
or browse the [roadmap board](https://github.com/orgs/cryptuon/projects/1) to join them.

[![Contributors](https://contrib.rocks/image?repo=cryptuon/njord)](https://github.com/cryptuon/njord/graphs/contributors)

See the [org-wide contributors wall](https://github.com/cryptuon/.github/blob/main/CONTRIBUTORS.md).

---

## License

[MIT](LICENSE)

---

## Part of Cryptuon Research

`njord` is one of [20 open-source blockchain-infrastructure projects](https://www.cryptuon.com/projects) from **[Cryptuon Research](https://www.cryptuon.com)** — blockchain theory, shipped as protocols.

**Related projects:** [Mentat](https://mentat.cryptuon.com/) · [Moby Market](https://mobymarket.cryptuon.com/) · [Sarpoy](https://sarpoy.cryptuon.com/)

Docs: [docs.cryptuon.com/njord](https://docs.cryptuon.com/njord/) · Contact: [contact@cryptuon.com](mailto:contact@cryptuon.com)
