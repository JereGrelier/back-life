# Security Policy

## Supported versions

This is a personal AGPL research / spectator POC. There is no LTS guarantee. Security fixes, when made, land on the default branch.

## Reporting a vulnerability

Please **do not** open a public GitHub issue for security problems.

Email the maintainer via the GitHub profile linked on [JereGrelier/back-life](https://github.com/JereGrelier/back-life) (or use GitHub’s **private vulnerability reporting** if enabled on the repo).

Include:

- Affected commit / tag if known
- Steps to reproduce
- Impact (data leak, XSS in the local UI, supply-chain note, etc.)

Expect an acknowledgment when possible; there is no SLA.

## Scope notes

- The web app runs entirely in the browser (IndexedDB session). There is no backend auth.
- Do not commit secrets, tokens, or personal `.map` dumps with private data into PRs.
- Dependencies: report known CVEs in `pnpm` lockfile packages as usual.
