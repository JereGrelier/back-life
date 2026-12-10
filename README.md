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
pnpm test:e2e          # preuve P1 (Playwright ; 1er run : pnpm --filter @back-life/web test:e2e:install)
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
- Replay scrubber : revenir à une année checkpointée (ring + persist IndexedDB)
- Preuve : suivre 5–8 vies sur 1–2 ans simulés (migrations / relations visibles) — `pnpm test:e2e`
- Vue Vie (observe-only) : chronique + itinéraire carte (routes FMG si présentes, sinon vol d’oiseau)

## Suite visuelle (burgs)

- **A (fait)** : rescale selon pop / richesse / capitale
- **B (fait)** : glyphs simples (hut → house → hall → keep → palace)
- **C (futur)** : sprites / silhouettes 2.5D de bâtiments — hors scope POC

## Fiche burg (MVP P1)

Overlay existant (`InspectPanel`) : stats, habitabilité cellule hôte, **vies présentes** (cohorte à `burgId`) → Vue Vie.

Hors scope volontaire (ne pas démarrer sans géométrie / besoin produit clair) :

| ID | Sujet | Stance | Condition de réouverture |
|----|--------|--------|--------------------------|
| B1 | Plan schématique / mesh rues-lots (import Watabou / FMG city) | No POC | Besoin d’échelle intra-burg + pipeline géométrie dédié |
| B2 | Écran / route dédiée « détail burg » (hors overlay carte) | No | Overlay saturé **et** contenu qui ne tient plus en fiche |
| B3 | Chronique burg analogue à `LifePanel` (itinéraire ville) | Go mince | Follow burg utile mais journal seul insuffisant |
| B4 | Sprites 2.5D bâtiments (= C ci-dessus) | Futur | Après A/B ; pas bloquant vies |

## Évolutions différées (post-P1)

Conservées volontairement hors scope. Ne pas implémenter en bloc — rouvrir seulement si le feed P1 sature.

| ID | Sujet | Stance | Condition de réouverture |
|----|--------|--------|--------------------------|
| O1 | Métiers + inventaire mince + purse read-only | Go mince | Feed vies trop plat ; agents n’écrivent pas wealth/pop macro |
| O2 | Combat / dialogue **auto** (events `life`) | Go auto | Rivaux trop plats ; **pas** d’UI turn-based (casse observe-only) |
| O3 | Sous-ticks **saison** (×4) | Go conditionnel | Année trop grossière pour needs ; macro reste annuelle |
| O4 | 1000+ NPCs | Go conditionnel | Uniquement avec LOD hot/cold (~50–100 simulés) ; pas un ×N naïf sur la cohorte |
| — | Jour monde entier | No | Redesign règles + explosion snapshots |
| — | Combat / dialogue turn-based (UI) | No produit | Pivot Sims — hors contrat observer |

Ordre d’attaque si réouverture : **O1 → O2 → O3 → O4** ; burgs **B3 → B4** (B1/B2 restent No sans nouveau signal).
