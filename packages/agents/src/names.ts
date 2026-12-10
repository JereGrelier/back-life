import type { Culture, Rng } from "@back-life/shared";

const GIVEN = [
  "Asha",
  "Bram",
  "Cora",
  "Dalen",
  "Eira",
  "Fen",
  "Gwen",
  "Hale",
  "Ivo",
  "Jora",
  "Kade",
  "Lira",
  "Mira",
  "Nils",
  "Ora",
  "Piet",
  "Quin",
  "Rhea",
  "Soren",
  "Tessa",
  "Una",
  "Vig",
  "Wren",
  "Yara",
] as const;

const FAMILY = [
  "Ash",
  "Brook",
  "Crow",
  "Dale",
  "Forge",
  "Glen",
  "Hart",
  "Kee",
  "Lake",
  "Moss",
  "North",
  "Pike",
  "Reed",
  "Stone",
  "Thorn",
  "Vale",
  "Wold",
] as const;

/** Deterministic given + family; optional culture prefix flavour. */
export function pickPersonName(
  rng: Rng,
  culture: Culture | undefined,
  used: ReadonlySet<string>,
): string {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const given = GIVEN[rng.nextInt(GIVEN.length)]!;
    const family = FAMILY[rng.nextInt(FAMILY.length)]!;
    const base = `${given} ${family}`;
    const name =
      culture && culture.name.trim() && rng.chance(0.35)
        ? `${given} ${culture.name.trim().split(/\s+/)[0]}`
        : base;
    if (!used.has(name)) return name;
  }
  return `Wanderer ${rng.nextInt(9000) + 1000}`;
}
