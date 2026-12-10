import type { EventKind, Rng } from "@back-life/shared";

export interface EventTextContext {
  readonly stateName?: string;
  readonly otherStateName?: string;
  readonly capitalName?: string;
  readonly cultureName?: string;
  readonly burgName?: string;
  readonly delta?: number;
  readonly cellId?: number;
  readonly cellCount?: number;
  readonly prevPop?: number;
  readonly nextPop?: number;
  /** Sub-flavour when several outcomes share a kind (e.g. war raid vs seize). */
  readonly flavour?: string;
}

export interface EventText {
  readonly title: string;
  readonly body: string;
}

type Template = (ctx: RequiredNames, rng: Rng) => EventText;

interface RequiredNames {
  readonly state: string;
  readonly other: string;
  readonly capital: string;
  readonly culture: string;
  readonly burg: string;
  readonly delta: number;
  readonly cellId: number;
  readonly cellCount: number;
  readonly prevPop: number;
  readonly nextPop: number;
  readonly flavour: string;
}

/**
 * Deterministic procedural chronicle from kind + world slots.
 * Consumes RNG only for template variant selection.
 */
export function narrateEvent(
  kind: EventKind,
  ctx: EventTextContext,
  rng: Rng,
): EventText {
  const names = resolveNames(ctx);
  if (kind === "info" && names.flavour === "stand_down") {
    return STAND_DOWN(names, rng);
  }
  const bank = BANKS[kind] ?? BANKS.info;
  const pick = bank[rng.nextInt(bank.length)]!;
  return pick(names, rng);
}

function resolveNames(ctx: EventTextContext): RequiredNames {
  return {
    state: ctx.stateName?.trim() || "a distant realm",
    other: ctx.otherStateName?.trim() || "its neighbour",
    capital: ctx.capitalName?.trim() || "the capital",
    culture: ctx.cultureName?.trim() || "the local folk",
    burg: ctx.burgName?.trim() || "a frontier town",
    delta: Number.isFinite(ctx.delta) ? Number(ctx.delta) : 0,
    cellId: Number.isFinite(ctx.cellId) ? Number(ctx.cellId) : 0,
    cellCount: Number.isFinite(ctx.cellCount) ? Number(ctx.cellCount) : 0,
    prevPop: Number.isFinite(ctx.prevPop) ? Number(ctx.prevPop) : 0,
    nextPop: Number.isFinite(ctx.nextPop) ? Number(ctx.nextPop) : 0,
    flavour: ctx.flavour?.trim() || "",
  };
}

function pickLine(rng: Rng, lines: readonly string[]): string {
  return lines[rng.nextInt(lines.length)]!;
}

function wealthTone(delta: number): string {
  const mag = Math.abs(delta);
  if (mag < 20) return "a modest shift";
  if (mag < 60) return "a notable swing";
  return "a dramatic upheaval";
}

function popTone(prev: number, next: number): string {
  if (prev <= 0) return "uncertain numbers";
  const ratio = next / prev;
  if (ratio < 0.85) return "a sharp contraction";
  if (ratio < 0.95) return "a worrying dip";
  if (ratio > 1.1) return "a sudden swell";
  return "a gentle rise";
}

const BANKS: Record<EventKind, readonly Template[]> = {
  boom: [
    (c, rng) => ({
      title: `${c.state} enjoys a prosperous harvest`,
      body: [
        pickLine(rng, [
          `Granaries around ${c.capital} overflow after mild rains.`,
          `Fields of ${c.state} yield more than the stewards dared hope.`,
        ]),
        `Treasurers record ${wealthTone(c.delta)} in the ledgers (¤${Math.round(c.delta)}).`,
        pickLine(rng, [
          `${c.culture} toast the season in market squares.`,
          `Caravans leave ${c.burg} heavier than they arrived.`,
        ]),
      ].join(" "),
    }),
    (c, rng) => ({
      title: `Trade flourishes in ${c.state}`,
      body: [
        pickLine(rng, [
          `Merchants of ${c.burg} cut new deals along the river roads.`,
          `Harbour tallies in ${c.capital} climb week after week.`,
        ]),
        `Coffers swell by roughly ¤${Math.round(Math.abs(c.delta))}.`,
        pickLine(rng, [
          `Even rivals concede that ${c.state} walks in favour.`,
          `${c.culture} claim the winds themselves bent toward profit.`,
        ]),
      ].join(" "),
    }),
    (c, rng) => ({
      title: `${c.state} fills its coffers`,
      body: [
        `Scribes in ${c.capital} ink fresh black into the royal books.`,
        `The surplus (${wealthTone(c.delta)}) funds roads, feasts, and quiet bribes.`,
        pickLine(rng, [
          `Bards already compose verses about the golden year.`,
          `Peasants near ${c.burg} speak of full pots and fewer taxmen.`,
        ]),
      ].join(" "),
    }),
  ],
  decline: [
    (c, rng) => ({
      title: `${c.state} faces lean times`,
      body: [
        pickLine(rng, [
          `Accounts from ${c.capital} turn sour as debts mature.`,
          `Workshops near ${c.burg} shutter earlier each evening.`,
        ]),
        `Ledgers show ${wealthTone(c.delta)} — roughly ¤${Math.round(Math.abs(c.delta))} lost.`,
        pickLine(rng, [
          `${c.culture} mutter that the gods have turned away.`,
          `Courtiers blame weather, rivals, and one another.`,
        ]),
      ].join(" "),
    }),
    (c, rng) => ({
      title: `Merchants flee the markets of ${c.state}`,
      body: [
        `Stalls in ${c.capital} stand half-empty by midday.`,
        `Coin drains from the realm (${wealthTone(c.delta)}).`,
        pickLine(rng, [
          `Guards watch ${c.burg} for unrest as prices climb.`,
          `${c.culture} hide grain under floorboards.`,
        ]),
      ].join(" "),
    }),
    (c, rng) => ({
      title: `${c.state} struggles under debt`,
      body: [
        `Bondholders press ${c.capital} for payments that will not come.`,
        `A shortfall of ¤${Math.round(Math.abs(c.delta))} rattles the court.`,
        pickLine(rng, [
          `Whispers of abdication circulate among ${c.culture}.`,
          `Tax collectors return from ${c.burg} with empty satchels.`,
        ]),
      ].join(" "),
    }),
  ],
  war: [
    (c, rng) => {
      if (c.flavour === "seize") {
        return {
          title: `${c.state} seizes land from ${c.other}`,
          body: [
            `Banners of ${c.state} advance while ${c.other} falls back.`,
            c.cellId > 0
              ? `Surveyors mark cell ${c.cellId} as newly held ground.`
              : `Frontier posts change hands overnight.`,
            pickLine(rng, [
              `${c.culture} of the borderlands wake under a different crown.`,
              `Smoke still hangs above ${c.burg} when the scribes record the victory.`,
            ]),
          ].join(" "),
        };
      }
      return {
        title: pickLine(rng, [
          `${c.state} raids the frontiers of ${c.other}`,
          `${c.other} repels a probe from ${c.state}`,
          `Skirmishes flare between ${c.state} and ${c.other}`,
        ]),
        body: [
          pickLine(rng, [
            `Light cavalry from ${c.state} tests the watchtowers of ${c.other}.`,
            `Night fires bloom along the contested marches.`,
          ]),
          `Neither realm commits its full host — yet.`,
          pickLine(rng, [
            `Chroniclers in ${c.capital} call it a warning shot.`,
            `Refugees from ${c.burg} fill the inland roads.`,
          ]),
        ].join(" "),
      };
    },
  ],
  border_shift: [
    (c, rng) => ({
      title:
        c.cellId > 0
          ? `The border near cell ${c.cellId} is redrawn`
          : `A frontier line is redrawn`,
      body: [
        `${c.state} claims what ${c.other} can no longer hold.`,
        pickLine(rng, [
          `Stone markers are dragged at dawn; maps will catch up later.`,
          `Local elders near ${c.burg} swear the creek was always the true line.`,
        ]),
        pickLine(rng, [
          `${c.culture} keep their customs even as the colours change.`,
          `Couriers race to ${c.capital} with ink-stained revisions.`,
        ]),
      ].join(" "),
    }),
  ],
  peace: [
    (c, rng) => ({
      title: `${c.state} and ${c.other} renew a quiet treaty`,
      body: [
        pickLine(rng, [
          `Envoys meet halfway between ${c.capital} and foreign courts.`,
          `Gifts of salt and silk pass without trumpets.`,
        ]),
        `Raiding pauses; merchants reopen closed tracks.`,
        pickLine(rng, [
          `${c.culture} celebrate with restrained feasts — peace can sour.`,
          `Scribes note the pact, already drafting its loopholes.`,
        ]),
      ].join(" "),
    }),
  ],
  plague: [
    (c, rng) => ({
      title: `Plague sweeps through ${c.state}`,
      body: [
        pickLine(rng, [
          `Fever takes root in alleys around ${c.capital}.`,
          `Healers in ${c.burg} run out of herbs within days.`,
        ]),
        c.cellCount > 0
          ? `Some ${c.cellCount} districts report empty hearths.`
          : `Whole wards fall silent before the census can count them.`,
        pickLine(rng, [
          `${c.culture} hang charms on doors and wait.`,
          `The court flees briefly, then pretends courage.`,
        ]),
      ].join(" "),
    }),
  ],
  famine: [
    (c, rng) => ({
      title: "Famine spreads across the lands",
      body: [
        pickLine(rng, [
          `Granaries crack open to dust; livestock grow thin.`,
          `Children queue for watery broth outside ${c.burg || "town gates"}.`,
        ]),
        `Tallies speak of ${popTone(c.prevPop, c.nextPop)} in living souls.`,
        pickLine(rng, [
          `Pilgrims ask whether the gods still listen.`,
          `Rulers debate relief while the roads fill with the hungry.`,
        ]),
      ].join(" "),
    }),
  ],
  growth: [
    (c, rng) => ({
      title: "Populations swell after a mild year",
      body: [
        pickLine(rng, [
          `Cradles rock in every parish; labour is suddenly plentiful.`,
          `New roofs rise beyond the old walls of ${c.burg}.`,
        ]),
        `Census clerks note ${popTone(c.prevPop, c.nextPop)}.`,
        pickLine(rng, [
          `${c.culture} call it a blessing and plan larger feasts.`,
          `Stewards in ${c.capital} worry about feeding so many mouths next winter.`,
        ]),
      ].join(" "),
    }),
  ],
  info: [
    (c, rng) => ({
      title: pickLine(rng, [
        `Chroniclers note unrest in ${c.state}`,
        `A comet is sighted over ${c.state}`,
        `Pilgrims throng the roads of ${c.state}`,
        `Bards sing a new epic in ${c.state}`,
      ]),
      body: [
        pickLine(rng, [
          `Rumours thicken in the taverns of ${c.capital}.`,
          `Street prophets near ${c.burg} gather curious crowds.`,
        ]),
        pickLine(rng, [
          `${c.culture} argue whether the omen is bright or dark.`,
          `The court records the tale without choosing a side.`,
        ]),
        pickLine(rng, [
          `By spring the story will have grown three new endings.`,
          `Foreign spies copy the gossip into ciphered letters.`,
        ]),
      ].join(" "),
    }),
  ],
  /** Agent life events are narrated in @back-life/agents; stub for type completeness. */
  life: [
    (c, rng) => ({
      title: pickLine(rng, [`A life turns in ${c.burg}`, `Word of a traveller in ${c.state}`]),
      body: `Chroniclers in ${c.capital} jot a personal note among the state ledgers.`,
    }),
  ],
};

const STAND_DOWN: Template = (c, rng) => ({
  title: `${c.state} massed troops but stood down`,
  body: [
    `Columns gather outside ${c.capital}, then melt back to garrisons.`,
    pickLine(rng, [
      `Supply trains turn around before reaching ${c.burg}.`,
      `Officers blame mud, messengers, and missing orders.`,
    ]),
    pickLine(rng, [
      `Neighbours breathe easier — for a season.`,
      `${c.culture} keep their shutters barred another night anyway.`,
    ]),
  ].join(" "),
});
