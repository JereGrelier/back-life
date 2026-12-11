# Contributing

Thanks for considering a contribution. This is a small AGPL POC — keep changes focused.

## Ground rules

- **Observer, not Sims** — read-heavy UI; no turn-based combat/dialogue UI.
- **No LLM** on the critical path.
- **No FMG fork** — interop via `.map` import only (`packages/fmg-import`).
- **License**: contributions are AGPL-3.0-only. SettleMaker usage stays GPL-compatible (see `NOTICE`).

## Setup

```bash
pnpm install
pnpm test
pnpm --filter @back-life/web dev
```

First Playwright run: `pnpm --filter @back-life/web test:e2e:install`.

## Workflow

1. Open an issue first for non-trivial work (bug or feature templates).
2. Branch from `main`, keep PRs small and reviewable.
3. Prefer tests with behavior changes (`packages/*`, `apps/web`).
4. Use the PR template checklist before requesting review.

## Security

See [SECURITY.md](./SECURITY.md). Do not file public issues for vulnerabilities.
