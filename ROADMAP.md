# Njord Roadmap

**Njord is programmable USDC payment rails on Solana: escrowed budgets that pay out automatically, per verified action, after a configurable hold period. Settled by a program, not a human.** That primitive was built for affiliate marketing, but it is the same primitive the 2026 agent economy needs: autonomous software that pays per action, per conversion, and per API call without a person approving each transfer.

This document lays out where Njord is today, where it is going, and — most importantly — the **cheapest realistic path to a production deployment**.

> Positioning note: everything below is grounded in what the protocol actually does today (see [README](README.md), [architecture](njord-docs/docs/architecture.md), [protocol flow](njord-docs/docs/protocol_flow.md)). The agent-economy framing is a direction, not a claim about shipped features. We flag what is live, what is planned, and what is speculative.

---

## Vision: an agent-native payment leg

The pattern emerging across 2026 crypto is **agentic payments** — the x402 / HTTP-402 revival, stablecoin rails, and sub-second settlement that let autonomous agents and programs pay each other without a human in the loop. An agent that buys compute, pays a data provider, or rewards another agent for completing a task needs exactly three things:

1. **A funded, escrowed budget** it cannot overspend.
2. **Payment triggered by a verified action** — pay-per-conversion, pay-per-action, pay-per-call — not a manual invoice.
3. **Settlement fast and cheap enough** to sit inside a request/response loop.

The Anchor program implements the first two and the on-chain half of the third. A company funds a campaign escrow in USDC; when a verified action (`record_attribution`) is submitted, the program calculates the commission and fees, and `settle_attribution` pays the earner from escrow once the hold period (0 to 7 days by tier, or set per campaign) has passed. The off-chain pieces that submit actions are not finished yet ([#1](https://github.com/cryptuon/njord/issues/1), [#2](https://github.com/cryptuon/njord/issues/2)), and end-to-end latency and cost have not been measured ([#11](https://github.com/cryptuon/njord/issues/11)). Swap "affiliate" for "agent" and "conversion" for "completed action" and the same escrow-and-settle machinery becomes a payment leg for the agent economy.

Njord's roadmap therefore has two tracks that share one codebase:

- **Track A — Affiliate marketing (today):** the shipped product. Companies, affiliates, bridge operators, human-facing dashboards.
- **Track B — Agentic payments (direction):** expose the same escrow/attribution/settlement primitives as a general "pay-per-verified-action" API that agents and backends can call directly.

---

## Where Njord is today

- Core Anchor program live on **Solana devnet** (`Hm5WfS2KL4UPaUqVJ3vadCuPMCftw2oybqvpDr7fn9Hv`).
- Campaign registry, affiliate registry, attribution engine, escrow manager, bridge registry, and governance instructions implemented.
- `@njord/sdk` (TypeScript) with PDA derivation and account fetching; `@njord/react`, `@njord/bridge-sdk`, `@njord/indexer` packages present.
- 225 TypeScript unit tests run in CI (`pnpm test`); the Anchor integration suite in `tests/njord.ts` is not yet run in CI ([#4](https://github.com/cryptuon/njord/issues/4)). MIT-licensed; upgradeable program.
- **Not yet:** mainnet deployment, security audit, production monitoring. There is no token: the earlier NJORD token design has been withdrawn, and whether Njord ever has one is for the community to decide by consensus. Devnet USDC is a faucet mint, not the canonical mainnet USDC.

---

## Milestones

### Near-term (0–3 months) — production-viable core

- [ ] Freeze the instruction surface for a v1 audit scope (campaign, escrow, attribution, payout).
- [ ] One independent security audit of the core program (see *Cheapest path to production* below).
- [ ] Wire the **canonical mainnet USDC mint** (`EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`) as a first-class settlement asset; remove any hardcoded devnet/placeholder mints from init scripts.
- [ ] Harden escrow/fee parameters: fee bounds, per-attribution idempotency, hold-period defaults, refund paths.
- [ ] SDK stability pass: pin the IDL, semver the `@njord/sdk` public API, publish to npm.
- [ ] Basic monitoring: program-log alerting, escrow-balance watchers, failed-tx dashboards.

### Mid-term (3–9 months) — agent-ready surface (Track B)

- [ ] **`pay-per-action` API**: a thin, documented interface over `record_attribution` + payout so any backend (including an autonomous agent) can register an action and trigger settlement.
- [ ] **x402 / HTTP-402 adapter (exploratory):** map a "402 Payment Required" response to a Njord escrow release, so an agent can settle a per-request charge against a pre-funded budget.
- [ ] Batch attributions in a single transaction to amortize cost for high-frequency payers.
- [ ] Programmatic budget controls: rate limits, per-counterparty caps, spend ceilings — the guardrails an agent operator needs before letting software spend money.
- [ ] Reference bridge (Stripe/Razorpay) for fiat on/off ramps; keep the crypto-native path first-class.

### Long-term (9+ months) — scale and ecosystem

- [ ] Multi-touch attribution and ML-assisted fraud scoring.
- [ ] State compression for high-volume attribution accounts.
- [ ] Cross-program composability: allow other Solana programs (and, longer term, cross-chain intents) to invoke a Njord payout as one leg of an atomic action.
- [ ] Governance UI, delegation, and treasury multi-sig hardening.
- [ ] E-commerce and platform integrations (Shopify, WooCommerce, WordPress) for the human affiliate track.

---

## Cheapest path to production

**Recommendation: ship on Solana mainnet-beta. It is already the cheapest production-viable target for this workload, and Njord is built for it — so "cheapest path" is a *hardening* problem, not a *porting* problem.**

### Why Solana mainnet-beta, not an alternative chain

The temptation is to chase a cheaper L2. For Njord's workload — many small, high-frequency, stablecoin micro-settlements — Solana is hard to beat on the metric that matters (cost per settled payment), and switching chains would throw away the entire Anchor codebase:

| Target | Per-tx cost | Native USDC | Sub-second finality | Port cost from current code |
|--------|-------------|-------------|---------------------|-----------------------------|
| **Solana mainnet-beta** | **~$0.00025** | Yes (circle-issued) | Yes (~400ms) | **None — same program** |
| Base / Optimism (EVM L2) | ~$0.001–0.01+ | Yes | No (~2s soft, L1 finality slower) | Full rewrite in Solidity |
| Arbitrum (EVM L2) | ~$0.001–0.01+ | Yes | No | Full rewrite in Solidity |
| Ethereum L1 | $0.50–5+ | Yes | No | Full rewrite; economically nonviable for micro-payouts |

For pay-per-action micro-settlement, Solana's fee is 4–40x lower than the cheapest EVM L2 and requires **zero migration**. A rewrite would cost months of engineering and a fresh audit to reach a *worse* cost profile. The cheapest path is the one that reuses everything already built.

### Concrete production-viability changes

Deploying the existing program to mainnet is one command (`anchor deploy --provider.cluster mainnet`). Being *production-viable* is the real work. In rough priority order:

1. **Security audit (blocking).** One independent audit of the core program is the largest single cost and the gate on everything else. Scope it tightly to the value-moving instructions (escrow, attribution, payout, fee, challenge) to keep the quote down; defer governance/token instructions to a later review. Fix findings, then re-verify the deployed bytecode matches the audited source.
2. **Mainnet USDC wiring.** Replace any devnet/placeholder mint in `scripts/init-protocol.ts` and SDK config with the canonical mainnet USDC mint. Add a guard that refuses to initialize a campaign against an unexpected mint.
3. **Escrow & fee parameters.** Lock protocol fee within audited bounds, enforce idempotent attribution (the `DuplicateAttribution` guard exists — verify it under mainnet conditions), confirm hold-period and refund logic, and add a minimum-viable-payout floor so fees never exceed the commission on tiny actions.
4. **Error handling & reverts.** Confirm every value-moving path fails closed: insufficient escrow, expired campaign, unregistered affiliate/agent, self-referral, and under-challenge states all revert cleanly (the `NjordError` set already covers these — validate on mainnet).
5. **Upgrade authority.** Transfer program upgrade authority to a treasury multi-sig before or immediately after mainnet deploy; consider a timelock. A single deployer key controlling upgradeable, value-holding code is the biggest avoidable risk.
6. **Monitoring & incident response.** Escrow-balance watchers, failed-transaction alerting, and a documented rollback/pause runbook. The program supports pausing campaigns — wire that into an on-call playbook.
7. **SDK stability & test coverage.** Pin and publish the IDL, semver the `@njord/sdk` surface, and keep the 219-test suite green against a mainnet-fork or a dedicated staging validator. Add explicit tests for the mainnet USDC path and the fee-floor edge cases.

### Minimum viable mainnet (the truly cheapest cut)

If budget is the hard constraint, the smallest deployable slice is: **audited escrow + attribution + payout, mainnet USDC, multi-sig upgrade authority, and monitoring** — bridge fiat ramps can follow later, and any token is a separate community decision, not a mainnet prerequisite. That slice is a working agent-payable settlement leg, and it is the cheapest thing that can safely hold real money.

---

## Related documents

- [README](README.md) — protocol overview and quick start
- [Deployment guide](docs/DEPLOYMENT.md) — mainnet deployment checklist
- [Architecture](njord-docs/docs/architecture.md) — on-chain and off-chain components
- [Protocol flow](njord-docs/docs/protocol_flow.md) — end-to-end settlement walkthrough
