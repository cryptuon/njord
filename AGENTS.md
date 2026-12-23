# AGENTS.md

Notes for coding agents (and humans) working on Njord: a Solana (Anchor) escrow program that pays USDC per verified action, plus TypeScript packages around it. The program is deployed to devnet only and has not been audited.

## Commands

These match `.github/workflows/ci.yml`. Node 22, pnpm 9.15.0 (from `packageManager` in `package.json`).

```sh
pnpm install --frozen-lockfile   # pnpm-lock.yaml is committed; do not use npm or yarn
pnpm format:check                # prettier over packages/*/src
pnpm lint                        # eslint; errors fail CI, warnings do not
pnpm typecheck                   # builds @njord/sdk first, then tsc --noEmit in every package
pnpm test                        # vitest, all packages, no network access needed
pnpm build                       # tsup for packages, vite/astro for apps
pnpm --filter @njord/sdk test    # one package
```

Anchor program (CI job `anchor-build`): Anchor 1.0.3 (`Anchor.toml`), Agave/Solana CLI 3.1.10, stable Rust.

```sh
anchor build --ignore-keys       # builds programs/njord and writes target/idl/njord.json
anchor test                      # tests/njord.ts on a local validator; not run in CI yet (#4)
```

Never point `anchor test`, `anchor deploy` or any script at mainnet, and never use a real wallet. Use a local validator (`solana-test-validator`) or devnet with a throwaway keypair.

## Layout

- `programs/njord/src/`: the Anchor program.
  - `lib.rs`: instruction entry points.
  - `instructions/`: one file per area (`campaign.rs`, `affiliate.rs`, `attribution.rs`, `bridge.rs`, `challenge.rs`, `governance.rs`, `initialize.rs`).
  - `state/`: account structs and pure helpers (hold periods, tiers, commission maths).
  - `errors.rs`: `NjordError`.
- `packages/sdk` (`@njord/sdk`): PDA helpers, account reads, `hashCustomerId`. Ships the IDL in `src/idl/njord.json`; keep it in sync with the program when instruction accounts change. No transaction builders yet (#1).
- `packages/react` (`@njord/react`): React context, hooks and a zustand store. Write hooks throw `NotImplementedError` until #1 lands.
- `packages/bridge-sdk` (`@njord/bridge-sdk`): bridge operator server, Stripe and Razorpay webhooks, CLI. On-chain submission is a mock (#2).
- `packages/indexer` (`@njord/indexer`): log listener, Postgres (drizzle) and a GraphQL API.
- `apps/dashboard` (Vue + Vite) and `apps/website` (Astro): front ends.
- `tools/fraud-detection`: Python fraud scorer (uv project), not wired into CI.
- `tests/njord.ts`: Anchor integration tests. `scripts/init-protocol.ts`: protocol initialisation script.
- `documentation/`: MkDocs site published at https://docs.cryptuon.com/njord/. `njord-docs/`: older developer docs.
- Tests live in `packages/*/src/__tests__/`.

## Conventions

- TypeScript is strict, with `noUncheckedIndexedAccess` and `noPropertyAccessFromIndexSignature` (`tsconfig.base.json`). Use `process.env["NAME"]`, and handle `undefined` from indexing instead of using `!`.
- Unused parameters must start with `_`.
- Tests must not need network access. Mock `Connection` as the existing SDK tests do.
- Program arithmetic uses `checked_*` and returns `NjordError::ArithmeticOverflow`. Keep it that way.
- When you change an instruction's accounts (signer, writable, seeds), update `packages/sdk/src/idl/njord.json` in the same change.
- Customer identifiers go on-chain only as `hashCustomerId(...)` output, never raw.
- Keep GitHub Actions pinned by commit SHA, as in `ci.yml`.

## Do not touch

- Performance or cost figures in `README.md`, `ROADMAP.md` and `documentation/`. Do not add or change numbers without a reproducible measurement in the repo (#11).
- `.github/workflows/deploy-devnet.yml` and `deploy-mainnet.yml` unless the issue is about deployment; they use maintainer secrets.
- Program IDs in `Anchor.toml`, `declare_id!` and `NJORD_PROGRAM_ID`.
- `pnpm-lock.yaml` and `Cargo.lock` beyond what your change needs.

## Picking work

- Look for issues labelled [`agent-ready`](https://github.com/cryptuon/njord/issues?q=is%3Aissue+is%3Aopen+label%3Aagent-ready): they name the files involved and list "Done when" criteria.
- All open work is on the roadmap board: https://github.com/orgs/cryptuon/projects/1
- Comment on the issue to claim it, keep the PR to one issue, and link it with `Fixes #N`.
- See `CONTRIBUTING.md` for the PR flow and `SECURITY.md` for reporting vulnerabilities (public issues with the `security` label by default; private reporting when a finding must stay private).
