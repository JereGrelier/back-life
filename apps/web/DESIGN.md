# back-life Design System

**Direction:** map-first dark  
**Status:** generated 2026-12-10 (post UI audit)  
**Artifacts:** `design-tokens.json` · `design-preview.html` · this file

## Problem

The POC UI works, but the chrome fights the product:

- Warm cream + Palatino + terracotta reads as generic “AI parchment”
- Topbar mixes I/O, transport, layers, meta, and stats at one visual weight
- Map (FMG SVG / cells fallback) is dark; shell is light — constant contrast clash
- Tokens exist for 7 base colors; ~25 hard-coded hexes leak beside them

## Direction choice

| Option | Idea | Decision |
|--------|------|----------|
| A — Cream AI | `#f3efe6` + `#8b4518` + Palatino | Rejected — AI default cluster |
| **B — Map-first dark** | Shell matches FMG canvas; map is hero | **Live default** (`data-theme="dark"`) |
| **C — Papyrus chronicle** | Ochre fibre + vermillion seal + full serif | **Live dual** (`data-theme="papyrus"`) |

Toggle: **Fichier → Thème · dark|papyrus** (persisted in `SessionPrefs.theme`).

Chrome (B) recedes behind cartography. Papyrus (C) makes the chrome itself the manuscript. Map canvas stays dark in both.

### Papyrus (C)

- Tokens: `design-tokens-papyrus.json`
- Preview: `design-preview-papyrus.html`
- Diff vs AI cream: ochre `#e4d4b0` / desk `#c9b896`, seal `#9c2f1a`, Source Serif 4 UI, CSS fibre texture

## Competitive notes

| Source | Takeaway for back-life |
|--------|------------------------|
| [Azgaar FMG](https://azgaar.github.io/Fantasy-Map-Generator/) | Map full-bleed; chrome minimal / corner icons; options tucked away |
| [kepler.gl](https://kepler.gl/demo) | Dark tool shell; side panel for data; floating map controls; single accent |
| [Watabou City Generator](https://watabou.github.io/city-generator/) | Map is the UI; labels serif on-canvas; almost no chrome noise |

**Synthesis:** Kepler structure (dark observer tool) + FMG map primacy + Watabou restraint on chrome.

## Principles

1. **Map is the stage** — panels are glass over night sky, not a second product.
2. **One accent** — amber gold for primary/selection; cyan reserved for *life*.
3. **Serif is scarce** — brand wordmark only; UI is IBM Plex Sans.
4. **Observer, not Sims** — read-only density; no playful gradients or glass cards.
5. **Tokens over hex** — hover / selected / life / follow live in `:root`.

## Color

| Token | Hex | Role |
|-------|-----|------|
| `--bg` | `#121a24` | App shell |
| `--bg-elevated` | `#1b2838` | Map frame (matches current FMG iframe) |
| `--panel` | `#1e2d3d` | Side stack, overlays |
| `--panel-2` | `#243447` | Filter strip, reading pane |
| `--ink` | `#e8eef4` | Primary text |
| `--muted` | `#9aabbc` | Meta, captions |
| `--line` | `#33485c` | Borders |
| `--accent` | `#d4a35c` | Play, active toggles, selection rail |
| `--accent-ink` | `#1a140c` | Text on accent |
| `--life` | `#5eb8c7` | Life panel / kind-life |
| `--follow` | `#7cbc6e` | Follow rail |
| `--danger` | `#e07060` | Errors, war emphasis |

**Rationale:** Amber avoids purple-AI and cream-terracotta. Cyan keeps the existing life language (`#2f5f6a` → brighter for dark). Kind colors stay semantic, lifted ~1 step for dark backgrounds (see tokens `color.kind.*`).

**Contrast:** `--ink` on `--panel` ≈ 11:1; `--muted` on `--panel` ≈ 5.5:1 (WCAG AA body). Accent button uses dark ink on gold.

## Typography

| Role | Family | Size |
|------|--------|------|
| Brand | Fraunces / Source Serif 4 | `--text-xl` 22px |
| UI | IBM Plex Sans | `--text-md` 15px body |
| Micro | same | `--text-xs` 11px chips |
| Mono (years, ids) | IBM Plex Mono | optional |

**Rationale:** Avoid Inter/Roboto/system. Serif only on `h1.brand` so the map (FMG labels) keeps fantasy voice without painting the whole tool as a novel.

Scale: `xs / sm / md / lg / xl` — no arbitrary `0.68rem` / `0.72rem` scatter.

## Spacing & radius

- Scale: `4 / 8 / 12 / 16 / 20 / 24 / 32` → `--space-1` … `--space-8`
- Radius: `3` chips · `6` panels/buttons · `10` map frame · pill only for life stop index
- No multi-layer drop shadows; one overlay shadow for inspect/life cards

## Motion

- `120ms` hover/background
- `180ms` panel open
- Easing `cubic-bezier(0.2, 0.8, 0.2, 1)`
- Respect `prefers-reduced-motion: reduce` → instant

## Layout chrome (target IA)

**Pass B (live):** map clean + anchored side shell with exclusive tabs. No floating inspect/life overlays.

```
┌─ topbar ─────────────────────────────────────────────┐
│ brand │ TRANSPORT (play/step/speed/replay) │ layers │ ⋮ fichier │
│ meta one-liner · stats strip                         │
├──────────────────────────┬───────────────────────────┤
│ map (full, no overlays)  │ tabs: Fiche │ Vies │ Journal │
│  · legend / states       │ one panel at a time         │
└──────────────────────────┴───────────────────────────┘
```

Inspect selection (burg / state / person click) opens the **Fiche** tab. Follow alone stays on **Vies** (manage the cohort); open Fiche to read the chronicle. Pass A later: top-level pages + routes.

Breakpoints:

- `1100px` — collapse Fixture / import / export into **Fichier**
- `900px` — stack map above side panel (existing)

## Components (contract)

| Component | Rules |
|-----------|--------|
| Button | Default = panel + line; `.primary` = accent fill; `.is-active` = accent fill (no inline outlines) |
| File input | Hidden native; trigger looks like button |
| Toggle group | Shared `aria-pressed` + `.is-active` |
| Journal row | 4px kind rail + hover `--hover` + selected `--selected` |
| Life panel | Left border `--life`; badge uses `--life-soft` |
| Focus | `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px }` |

## Migration from current CSS

Do **not** big-bang rewrite. Order:

1. ✅ Replace `:root` tokens in `styles.css` with map-first set
2. ✅ Swap font link in `index.html` (Fraunces + IBM Plex Sans)
3. ✅ Remap hard-coded hovers (`#f0e8da` → `var(--hover)`, etc.) + kind/life colors
4. ✅ Unify `TimeControls` speed with `.is-active`
5. ✅ Restructure topbar markup (Transport · Calques · Fichier) + file inputs stylés

Preview: open `design-preview.html` in a browser (no build).

## Out of scope

- Full dark/light toggle (single dark observer theme)
- B4 S2+ multi-sprite packs / SettleMaker map footprints (S1 oblique glyphs are in)
- Redesigning FMG SVG internals
