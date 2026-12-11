# Map fixtures

## `sample-small.map`

Synthetic minimal Azgaar Fantasy-Map-Generator `.map` (classic CRLF layout) for tests and the POC UI.

- Pin reference format: FMG **v1.112.1** line indices (states@14, burgs@15, cell CSVs@16/17/21/25)
- Not produced by shipping FMG binary; structure mirrors documented save layout
- Real maps: export `.map` from [Azgaar FMG](https://azgaar.github.io/Fantasy-Map-Generator/) and load via the UI

## Optional large maps

`Fokakhal … .map` and `Terra Veni … .map` (~7 MB total) are real FMG exports kept for manual QA. They are **not** required for `pnpm test`. Prefer `sample-small.map` for CI and first-run clones. Removing them later does not shrink git history unless you rewrite history.

## Licence

Fantasy Map Generator is MIT © Max Haniyeu (Azgaar). Maps you generate are yours. This fixture cites the format for interoperability only — no FMG source code is vendored here.
