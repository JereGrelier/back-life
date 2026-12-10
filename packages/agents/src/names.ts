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
  "Alden",
  "Briar",
  "Cass",
  "Dara",
  "Ellis",
  "Faye",
  "Garr",
  "Hessa",
  "Idris",
  "Jules",
  "Kiri",
  "Leif",
  "Maia",
  "Neris",
  "Oren",
  "Perrin",
  "Rook",
  "Sable",
  "Tamsin",
  "Ulric",
  "Vera",
  "Wynn",
  "Zara",
  "Ansel",
  "Bex",
  "Calen",
  "Dune",
  "Elowen",
  "Fjorn",
  "Grita",
  "Harun",
  "Isla",
  "Joss",
  "Kael",
  "Lune",
  "Marten",
  "Nyx",
  "Odile",
  "Pax",
  "Quill",
  "Riven",
  "Syl",
  "Torin",
  "Ume",
  "Vesper",
  "Willa",
  "Ysold",
  "Zinn",
  "Aric",
  "Belen",
  "Ciro",
  "Dessa",
  "Eshan",
  "Freya",
  "Gideon",
  "Hana",
  "Ilya",
  "Jun",
  "Keira",
  "Lucan",
  "Maris",
  "Noa",
  "Osric",
  "Petra",
  "Remy",
  "Sigrid",
  "Theo",
  "Uri",
  "Vanya",
  "Wes",
  "Yael",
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
  "Amber",
  "Barrow",
  "Crest",
  "Dusk",
  "Elder",
  "Flint",
  "Gorse",
  "Hollow",
  "Iron",
  "Juniper",
  "Knot",
  "Lark",
  "Marsh",
  "Nettle",
  "Oak",
  "Pebble",
  "Quarry",
  "Raven",
  "Shore",
  "Tide",
  "Underhill",
  "Vesper",
  "Willow",
  "Yarrow",
  "Bracken",
  "Cinder",
  "Drift",
  "Ember",
  "Frost",
  "Gale",
  "Haven",
  "Ivy",
  "Jasper",
  "Kestrel",
  "Lumen",
  "Mire",
  "Norn",
  "Orchard",
  "Pine",
  "Quill",
  "Ridge",
  "Sparrow",
  "Tor",
  "Umber",
  "Vine",
  "Wick",
  "Zephyr",
] as const;

/** Deterministic given + family; optional culture / place flavour. */
export function pickPersonName(
  rng: Rng,
  culture: Culture | undefined,
  used: ReadonlySet<string>,
  placeHint?: string,
): string {
  for (let attempt = 0; attempt < 64; attempt += 1) {
    const given = GIVEN[rng.nextInt(GIVEN.length)]!;
    const family = pickFamily(rng, culture, placeHint);
    const name = `${given} ${family}`;
    if (!used.has(name)) return name;
  }
  return `Wanderer ${rng.nextInt(9000) + 1000}`;
}

function pickFamily(
  rng: Rng,
  culture: Culture | undefined,
  placeHint: string | undefined,
): string {
  const cultureToken = culture?.name.trim().split(/\s+/)[0];
  const placeToken = placeFamily(placeHint);
  const roll = rng.next();

  if (cultureToken && roll < 0.18) return cultureToken;
  if (placeToken && roll < 0.38) return placeToken;
  return FAMILY[rng.nextInt(FAMILY.length)]!;
}

/** Turn a burg / place name into a short surname-ish token. */
function placeFamily(placeHint: string | undefined): string | undefined {
  if (!placeHint) return undefined;
  const raw = placeHint.trim();
  if (!raw) return undefined;
  const first = raw.split(/[\s'-]+/).find((p) => p.length >= 3);
  if (!first) return undefined;
  const cleaned = first.replace(/[^A-Za-z]/g, "");
  if (cleaned.length < 3 || cleaned.length > 12) return undefined;
  return cleaned[0]!.toUpperCase() + cleaned.slice(1).toLowerCase();
}
