# For Bridge Operators

**Power the future of affiliate marketing. Run payment infrastructure, earn fees on every transaction.**

Bridge operators are the backbone of mainstream adoption. You run the infrastructure that connects fiat payments to on-chain settlement.

---

## What You Do

```mermaid
flowchart TD
    subgraph Bridge["🌐 Your Bridge Infrastructure"]
        API["Payment API"] --> PP["Payment Processor<br/>(Stripe, Razorpay, etc.)"]
        API --> AH["Attribution Handler"]
        AH --> SC["Solana Client"]
    end

    Customer["👤 Customer"] -->|"Pays with<br/>credit card"| API
    SC -->|"Submits<br/>attribution"| Protocol["⛓️ Njord Protocol"]
    Affiliate["📢 Affiliate"] -->|"Requests fiat<br/>withdrawal"| API
```

1. **Accept fiat payments** — Process credit cards, bank transfers, UPI, and local payment methods from customers
2. **Submit attributions on-chain** — Convert fiat transactions to on-chain attribution events on Solana
3. **Facilitate withdrawals** — Help affiliates convert crypto earnings back to local currency
4. **Detect fraud** — Run detection infrastructure to prevent fraudulent attributions

---

## Bridge Tiers

In the current design, a larger operator bond unlocks higher volume limits and better routing priority. Bond sizes and the bond asset are not final, and a bond earns no return of its own. The earlier NJORD token design has been withdrawn; see [Token design (withdrawn)](tokenomics.md).

| Tier | Min Bond | Daily Volume Cap | Fraud Tolerance |
|------|-----------|-----------------|-----------------|
| **Bronze** | Base bond | $10,000 | < 2% dispute rate |
| **Silver** | 5× base | $100,000 | < 1% dispute rate |
| **Gold** | 20× base | $1,000,000 | < 0.5% dispute rate |
| **Platinum** | 50× base | Unlimited | < 0.25% dispute rate |

!!! note "What the program enforces today"
    Once a bridge has recorded at least 50 attributions, `record_attribution` fails with `BridgeFraudToleranceExceeded` while the bridge's confirmed fraud count, as a share of its attributions, is above its tier's tolerance. Below 50 attributions the check is skipped, because one confirmed fraud in a small sample is a very high rate.

---

## Revenue Streams

| Stream | Description | Example |
|--------|-------------|---------|
| **Attribution Fees** | 1% of commissions processed through your bridge | $1M monthly volume = **$10,000/month** |
| **Conversion Spread** | Your fiat-to-crypto conversion rate (typically 0.5–2%) | $100 converted = $0.50–$2.00 |
| **Withdrawal Fees** | Per-withdrawal or percentage when affiliates cash out | $1 flat or 0.5% per withdrawal |

---

## Bridge Operator Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Registered: Post operator bond
    Registered --> Active: Pass health checks
    Active --> Active: Process attributions
    Active --> Suspended: Exceed fraud tolerance
    Active --> Unbonding: Request bond withdrawal
    Suspended --> Active: Cool down + remediate
    Suspended --> Banned: Repeated violations
    Unbonding --> [*]: 7-day unbonding complete
    Banned --> [*]: Permanent
```

---

## Setup Guide

### Prerequisites

- **Technical**: Server infrastructure, Node.js/TypeScript experience, payment gateway integration knowledge
- **Financial**: An operator bond (size and asset not final), SOL for transaction fees, settlement liquidity
- **Legal**: Business entity, payment processor relationships, local compliance

### Steps

1. **Post a bond** — Register as a bridge operator with an operator bond (devnet only; bond sizes are not final)
2. **Deploy infrastructure** — Clone the bridge SDK, configure environment, deploy with Docker
3. **Integrate payment provider** — Connect Stripe, Razorpay, or other local gateway API keys
4. **Configure & register** — Set your fees, region, and supported payment methods; register on-chain
5. **Start processing** — Begin handling attribution events; monitor your dashboard for volume and reputation

!!! warning "Strict liability"
    Bridges are slashed for any fraudulent attribution they submit, regardless of intent. Invest in detection infrastructure to protect your bond. See [Fraud Protection](fraud-protection.md) for details.

---

## Slashing Conditions

| Offense | Penalty |
|---------|---------|
| Per fraudulent attribution | 5% of attribution value (min 10 USDC) |
| Exceeds fraud tolerance | 10% stake slash + tier downgrade |
| Repeated violations | 50% slash + 30-day suspension |
| Proven collusion | 100% slash + permanent ban |

---

## Example Bridge Operators

| Operator | Region | Payment Methods |
|----------|--------|----------------|
| Bridge Alpha | US/EU | Stripe, Bank Transfer |
| Bridge Beta | India | Razorpay, UPI, Paytm |
| Bridge Gamma | LATAM | MercadoPago, PIX |
| Bridge Delta | SEA | GrabPay, GCash |

---

## Related Pages

- [Token design (withdrawn)](tokenomics.md) — Notice on the earlier NJORD token design
- [Fraud Protection](fraud-protection.md) — Detection requirements and slashing
- [How It Works](how-it-works.md) — Full protocol flow
- [Roadmap](roadmap.md) — Bridge infrastructure development timeline
