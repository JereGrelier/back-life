# back-life

POC personnel : importer une carte [Azgaar Fantasy-Map-Generator](https://azgaar.github.io/Fantasy-Map-Generator/), la faire évoluer année par année (rules-first), et regarder le monde via carte + journal.

Pas de LLM dans le chemin critique. Pas de fork FMG.

## Stack

- pnpm workspaces + Turborepo
- `packages/shared` — types `World` / `Person` + RNG déterministe
- `packages/fmg-import` — parse `.map` → `World`
- `packages/sim-core` — tick annuel (pop, wealth, war/events)
- `packages/agents` — cohorte notable (needs, agendas, relations, migrations)
- `apps/web` — Vite + React (import, carte, journal, follow, replay)

## Setup

```bash
pnpm install
pnpm test
pnpm --filter @back-life/web dev
```

Ouvre l’UI, charge la fixture ou un `.map` exporté depuis FMG, puis Play / Step.

## Générer une carte FMG compatible

1. Ouvre https://azgaar.github.io/Fantasy-Map-Generator/
2. Génère une carte (idéalement taille modeste pour le POC)
3. Save / export `.map`
4. Charge le fichier dans l’UI back-life

Le parser lit le layout classique (états ligne 14, burgs 15, CSV cells 16/17/21/25). Les versions récentes FMG restent supportées tant que ces indices tiennent. En cas d’échec : message d’erreur explicite.

## Licence

Code back-life : usage perso.

Format / interop FMG : MIT © Max Haniyeu (Azgaar). Aucun code source FMG n’est vendored. Voir `fixtures/maps/README.md`.

## Critère P0

- `pnpm --filter @back-life/fmg-import test` vert
- `pnpm --filter @back-life/sim-core test` : déterminisme + 50 ticks sans NaN
- UI : fixture → Play 50 ans → journal non vide, burgs colorés par État

## Critère P1

- `pnpm --filter @back-life/agents test` vert (spawn déterministe + tick agents)
- UI : cohorte 8–12 vies, Follow person/burg, filtre journal « Vies »
- Replay scrubber : revenir à une année checkpointée
- Preuve : suivre 5–8 vies sur 1–2 ans simulés (migrations / relations visibles)

## Suite visuelle (burgs)

- **A (fait)** : rescale selon pop / richesse / capitale
- **B (fait)** : glyphs simples (hut → house → hall → keep → palace)
- **C (futur)** : sprites / silhouettes 2.5D de bâtiments — hors scope POC
