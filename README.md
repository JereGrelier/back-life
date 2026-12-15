# back-life

POC personnel : importer une carte [Azgaar Fantasy-Map-Generator](https://azgaar.github.io/Fantasy-Map-Generator/), la faire évoluer année par année (rules-first, sans LLM sur le chemin critique), et observer le monde via carte + journal + vies suivables.

Pas de fork FMG.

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

Contributions : [CONTRIBUTING.md](./CONTRIBUTING.md). Sécurité : [SECURITY.md](./SECURITY.md).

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

### Offre de source (AGPL §13)

Si tu sers une version modifiée en réseau (ex. GitHub Pages), tu dois proposer le code source correspondant aux utilisateurs. Pour l’amont non modifié, ce dépôt est cette offre : <https://github.com/JereGrelier/back-life>. Le workflow Pages (`.github/workflows/deploy-pages.yml`) reste manuel tant que tu ne l’actives pas.

## Critère P0

- `pnpm --filter @back-life/fmg-import test` vert
- `pnpm --filter @back-life/sim-core test` : déterminisme + 50 ticks sans NaN
- UI : fixture → Play 50 ans → journal non vide, burgs colorés par État

## Critère P1

- `pnpm --filter @back-life/agents test` vert (spawn déterministe + tick agents)
- UI : cohorte 8–12 vies, Follow person/burg, filtre journal « Vies »
- Replay scrubber : revenir à une année checkpointée (ring + persist IndexedDB)
- Preuve : suivre 5–8 vies sur 1–2 ans simulés (migrations / relations visibles) — `pnpm test:e2e`
- Vue Vie (lecture seule) : chronique + itinéraire carte (routes FMG si présentes, sinon vol d’oiseau)

## Suite visuelle (burgs)

- **A (fait)** : rescale selon pop / richesse / capitale
- **B (fait)** : glyphs simples (hut → house → hall → keep → palace)
- **C / B4 S1 (fait)** : silhouettes 2.5D oblique (ombre + murs + toit) sur les 5 tiers
- **B4 S2 (fait)** : flags FMG (`port`/`temple`/`citadel`/`walls`/`shanty`) × 4 kits culture
- **B4 S3 (futur)** : SettleMaker footprints sur la carte — hors scope POC

## Fiche burg (MVP P1)

Onglet **Fiche** (panneau ancré) : stats, habitabilité cellule hôte, **plan SettleMaker** (SVG + GeoJSON en cache), **vies présentes** (cohorte à `burgId`) → Vue Vie.

| ID | Sujet | Stance | Notes |
|----|--------|--------|-------|
| B1 | Plan schématique / mesh (SettleMaker) | **Fait** | Worker + cache IndexedDB ; seed = `mapSeed|burgId` |
| B2 | Écran / route dédiée « détail burg » | **Pass A fait** | `#burg=<id>` + fiche plein écran mobile ; Pass B = fiche ancrée |
| B3 | Chronique burg analogue à `LifePanel` (itinéraire ville) | **Fait** | Beats arrivée/départ + chronique partagée follow |
| B4 | Sprites 2.5D bâtiments (= C ci-dessus) | **S2 fait** | S1 tiers ; S2 flags × kits culture ; S3 footprints = futur |

## Évolutions différées (post-P1)

Conservées volontairement hors scope. Ne pas implémenter en bloc — rouvrir seulement si le feed P1 sature.

| ID | Sujet | Stance | Condition de réouverture |
|----|--------|--------|--------------------------|
| O1 | Métiers + inventaire mince + purse read-only | **Fait** | — |
| O2 | Combat / dialogue **auto** (events `life`) | **Fait** | — (pas d’UI tour par tour) |
| O3 | Sous-ticks **saison** (×4) | **Fait** | — (macro annuelle ; needs/agendas ×4) |
| O4 | 1000+ NPCs (LOD hot/cold ~60/1000) | **Fait** | — |
| — | Jour monde entier | No | Redesign règles + explosion snapshots |
| — | Combat / dialogue tour par tour (UI) | No produit | Pivot Sims — hors contrat observer |

O1–O4, B2 Pass A, B3 et B4 S1–S2 faits. Restant : **B4 S3** (footprints) ; B2 page dédiée hors besoin actuel.
