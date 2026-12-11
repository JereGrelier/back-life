# back-life

Observer-style POC: import an [Azgaar Fantasy-Map-Generator](https://azgaar.github.io/Fantasy-Map-Generator/) `.map`, advance it year by year (rules-first, no LLM on the critical path), and watch the world through map + journal + followable lives.

POC personnel (FR) : même idée — import FMG, sim annuelle déterministe, pas de fork FMG.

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
pnpm test:e2e          # preuve P1 (Playwright ; 1er run : pnpm --filter @back-life/web test:e2e:install)
pnpm --filter @back-life/web dev
```

Ouvre l’UI, charge la fixture ou un `.map` exporté depuis FMG, puis Play / Step.

Contributions : see [CONTRIBUTING.md](./CONTRIBUTING.md). Security : [SECURITY.md](./SECURITY.md).

## Générer une carte FMG compatible

1. Ouvre https://azgaar.github.io/Fantasy-Map-Generator/
2. Génère une carte (idéalement taille modeste pour le POC)
3. Save / export `.map`
4. Charge le fichier dans l’UI back-life

Le parser lit le layout classique (états ligne 14, burgs 15, CSV cells 16/17/21/25). Les versions récentes FMG restent supportées tant que ces indices tiennent. En cas d’échec : message d’erreur explicite.

## Licence

Code back-life : **AGPL-3.0-only** (voir `LICENSE` et `NOTICE`).

SettleMaker (plans de burg) : **GPL-3.0-only** — voir `NOTICE` (pas AGPL).

Format / interop FMG : MIT © Max Haniyeu (Azgaar). Aucun code source FMG n’est vendored. Voir `fixtures/maps/README.md`.

### Source offer (AGPL §13)

If you run a modified version as a network service (e.g. GitHub Pages), you must offer corresponding source to users. This repository is that offer for the unmodified upstream: <https://github.com/JereGrelier/back-life>. The Pages workflow (`.github/workflows/deploy-pages.yml`) is manual-only until you enable it.

## Critère P0

- `pnpm --filter @back-life/fmg-import test` vert
- `pnpm --filter @back-life/sim-core test` : déterminisme + 50 ticks sans NaN
- UI : fixture → Play 50 ans → journal non vide, burgs colorés par État

## Critère P1

- `pnpm --filter @back-life/agents test` vert (spawn déterministe + tick agents)
- UI : cohorte 8–12 vies, Follow person/burg, filtre journal « Vies »
- Replay scrubber : revenir à une année checkpointée (ring + persist IndexedDB)
- Preuve : suivre 5–8 vies sur 1–2 ans simulés (migrations / relations visibles) — `pnpm test:e2e`
- Vue Vie (observe-only) : chronique + itinéraire carte (routes FMG si présentes, sinon vol d’oiseau)

## Suite visuelle (burgs)

- **A (fait)** : rescale selon pop / richesse / capitale
- **B (fait)** : glyphs simples (hut → house → hall → keep → palace)
- **C (futur)** : sprites / silhouettes 2.5D de bâtiments — hors scope POC

## Fiche burg (MVP P1)

Fiche burg (onglet **Fiche**, panneau ancré) : stats, habitabilité cellule hôte, **plan SettleMaker** (SVG + GeoJSON en cache), **vies présentes** (cohorte à `burgId`) → Vue Vie.

| ID | Sujet | Stance | Notes |
|----|--------|--------|-------|
| B1 | Plan schématique / mesh (SettleMaker) | **Fait** | Worker + cache IndexedDB ; seed = `mapSeed|burgId` |
| B2 | Écran / route dédiée « détail burg » | Partiel | Pass B : fiche ancrée (tabs) ; deep-link / pages = Pass A |
| B3 | Chronique burg analogue à `LifePanel` (itinéraire ville) | Go mince | Follow burg utile mais journal seul insuffisant |
| B4 | Sprites 2.5D bâtiments (= C ci-dessus) | Futur | Après A/B ; pas bloquant vies |

## Évolutions différées (post-P1)

Conservées volontairement hors scope. Ne pas implémenter en bloc — rouvrir seulement si le feed P1 sature.

| ID | Sujet | Stance | Condition de réouverture |
|----|--------|--------|--------------------------|
| O1 | Métiers + inventaire mince + purse read-only | **Fait** | — |
| O2 | Combat / dialogue **auto** (events `life`) | **Fait** | — (pas d’UI turn-based) |
| O3 | Sous-ticks **saison** (×4) | Go conditionnel | Année trop grossière pour needs ; macro reste annuelle |
| O4 | 1000+ NPCs (LOD hot/cold ~60/1000) | **Fait** | — |
| — | Jour monde entier | No | Redesign règles + explosion snapshots |
| — | Combat / dialogue turn-based (UI) | No produit | Pivot Sims — hors contrat observer |

Ordre d’attaque si réouverture : **O1 → O2 → O3 → O4** ; burgs **B3 → B4** (B2 reste No sans saturation overlay).
