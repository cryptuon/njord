# Security Policy

## Reporting a vulnerability

Please do not open a public issue, discussion or pull request for a security problem.

1. **Preferred:** use GitHub private vulnerability reporting. Open the repository's **Security** tab and click **Report a vulnerability**, or go directly to https://github.com/cryptuon/njord/security/advisories/new.
2. **Fallback:** email **contact@cryptuon.com** with "njord security" in the subject.

We aim to acknowledge reports within 48 hours.

Njord's Anchor program is deployed to **devnet only** and has **not been audited**. Reports about the program (escrow, attribution, settlement, challenges, governance), the TypeScript SDKs, the bridge webhook handling and the indexer are all in scope. Do not test against mainnet or against other people's campaigns or funds; use a local validator or devnet with throwaway keys.

When reporting, please include:

- A description of the vulnerability and its potential impact
- Steps to reproduce, or a proof-of-concept where possible
- The affected version (or commit) of the project
- Any mitigations or workarounds you've identified

## Coordinated disclosure

We'll work with you to understand the issue, assess severity, and prepare a fix. We ask that you:

- Give a reasonable window for a fix to land before any public disclosure
- Avoid testing against shared infrastructure, third-party services, or other users' data
- Don't use the vulnerability beyond what's needed to demonstrate it

Once a fix is shipped, we're happy to credit the reporter in release notes unless they prefer to remain anonymous.

## Scope

This policy covers the source code in this repository. It does not cover:

- Third-party dependencies (please report those upstream first)
- Issues in user infrastructure caused by misconfiguration
- Vulnerabilities that require physical access to the system

## Supported versions

This project is under active development. Security fixes are typically applied to the `main` branch and the most recent tagged release. Older versions may not receive backports unless specifically requested.

## Out-of-scope research

We don't operate a bug bounty program. Reports are appreciated, and credit is given for valid findings, but we don't offer monetary rewards at this time.
