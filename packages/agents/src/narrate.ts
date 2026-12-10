import type { Agenda, InventoryItem, Person, Rng } from "@back-life/shared";

export interface LifeNarration {
  readonly title: string;
  readonly body: string;
}

/** Macro shock that flavours flee / death / migrate text. */
export type LifeShock = "war" | "plague" | "famine";

export interface NarrateOpts {
  readonly cultureName?: string;
  readonly shock?: LifeShock | null;
  readonly purseDelta?: number;
  readonly gainedItem?: InventoryItem | null;
}

export function narrateMigrate(
  person: Person,
  fromBurg: string,
  toBurg: string,
  rng: Rng,
  opts: NarrateOpts = {},
): LifeNarration {
  const shock = opts.shock ?? null;
  const title =
    shock === "famine"
      ? `${person.name} leaves hungry ${fromBurg} for ${toBurg}`
      : shock === "plague"
        ? `${person.name} quits sickly ${fromBurg} for ${toBurg}`
        : shock === "war"
          ? `${person.name} pulls away from embattled ${fromBurg} toward ${toBurg}`
          : `${person.name} leaves ${fromBurg} for ${toBurg}`;
  return {
    title,
    body: pick(rng, shockBodies(shock, fromBurg, toBurg, person.name, "migrate")),
  };
}

export function narrateFlee(
  person: Person,
  fromBurg: string,
  toBurg: string,
  rng: Rng,
  opts: NarrateOpts = {},
): LifeNarration {
  const shock = opts.shock ?? null;
  const title =
    shock === "war"
      ? `${person.name} flees war near ${fromBurg}`
      : shock === "plague"
        ? `${person.name} flees plague in ${fromBurg}`
        : shock === "famine"
          ? `${person.name} flees famine in ${fromBurg}`
          : `${person.name} flees ${fromBurg}`;
  return {
    title,
    body: pick(rng, shockBodies(shock, fromBurg, toBurg, person.name, "flee")),
  };
}

export function narrateMeet(
  a: Person,
  b: Person,
  burgName: string,
  kind: "friend" | "rival",
  rng: Rng,
  opts: NarrateOpts = {},
): LifeNarration {
  const folk = folkLabel(opts.cultureName);
  if (kind === "rival") {
    return {
      title: `${a.name} and ${b.name} clash in ${burgName}`,
      body: pick(rng, [
        `A sharp word in the square sours into lasting rivalry among ${folk}.`,
        `Pride meets pride; neither yields.`,
        `Trade talk turns bitter between them in ${burgName}.`,
      ]),
    };
  }
  return {
    title: `${a.name} befriends ${b.name}`,
    body: pick(rng, [
      `Shared labour among ${folk} softens strangers into allies.`,
      `An evening by the fire in ${burgName} seals a quiet friendship.`,
      `They find common cause and keep each other's counsel.`,
    ]),
  };
}

/** Later beat for an existing co-located friend or rival. */
export function narrateTieFollowUp(
  a: Person,
  b: Person,
  burgName: string,
  kind: "friend" | "rival",
  rng: Rng,
  opts: NarrateOpts = {},
): LifeNarration {
  const folk = folkLabel(opts.cultureName);
  if (kind === "rival") {
    return {
      title: `${a.name} and ${b.name} spar again in ${burgName}`,
      body: pick(rng, [
        `Old grudges among ${folk} flare in the market.`,
        `A second quarrel deepens the rift between them.`,
        `Neither forgets; ${burgName} hears the raised voices.`,
      ]),
    };
  }
  return {
    title: `${a.name} and ${b.name} renew ties in ${burgName}`,
    body: pick(rng, [
      `Shared hardship among ${folk} knits the friendship tighter.`,
      `They trade favours and keep watch over one another.`,
      `Another season in ${burgName} proves the bond holds.`,
    ]),
  };
}

/** Auto-resolved skirmish (observe-only — no turn UI). */
export function narrateSkirmish(
  a: Person,
  b: Person,
  burgName: string,
  rng: Rng,
  opts: NarrateOpts & { readonly severe?: boolean } = {},
): LifeNarration {
  const folk = folkLabel(opts.cultureName);
  const severe = opts.severe === true;
  return {
    title: severe
      ? `${a.name} bloodies ${b.name} in ${burgName}`
      : `${a.name} skirmishes with ${b.name} in ${burgName}`,
    body: pick(
      rng,
      severe
        ? [
            `Steel flashes among ${folk}; ${a.name} leaves ${b.name} hurt in the dust of ${burgName}.`,
            `A savage clash ends with ${b.name} limping away while ${folk} look on.`,
            `No quarter in the alley — ${a.name} wins, and ${b.name} pays in blood.`,
          ]
        : [
            `Fists and insults collide among ${folk} until neighbours pull them apart.`,
            `A short scrap in ${burgName} settles nothing; both walk away bruised.`,
            `Blades stay sheathed, but pride takes cuts on both sides.`,
          ],
    ),
  };
}

/** Auto dialogue / parley between friends (templates in the event body). */
export function narrateDialogue(
  a: Person,
  b: Person,
  burgName: string,
  rng: Rng,
  opts: NarrateOpts = {},
): LifeNarration {
  const folk = folkLabel(opts.cultureName);
  const scripts: readonly (readonly string[])[] = [
    [
      `${a.name}: "The roads feel thinner this year."`,
      `${b.name}: "Then we watch each other's backs."`,
      `They clasp forearms and part among ${folk} in ${burgName}.`,
    ],
    [
      `${a.name}: "Rumour says the granaries run low."`,
      `${b.name}: "Share what we can; starve alone and we fall together."`,
      `Quiet counsel ends with a nod in ${burgName}.`,
    ],
    [
      `${a.name}: "I sleep easier knowing you walk these streets."`,
      `${b.name}: "And I, knowing your door stays open."`,
      `Among ${folk}, friendship needs few words.`,
    ],
  ];
  const lines = scripts[rng.nextInt(scripts.length)]!;
  return {
    title: `${a.name} and ${b.name} talk in ${burgName}`,
    body: lines.join(" "),
  };
}

/** Verbal quarrel — softer than skirmish, still auto. */
export function narrateQuarrel(
  a: Person,
  b: Person,
  burgName: string,
  rng: Rng,
  opts: NarrateOpts = {},
): LifeNarration {
  const folk = folkLabel(opts.cultureName);
  return {
    title: `${a.name} quarrels with ${b.name} in ${burgName}`,
    body: pick(rng, [
      `Sharp words among ${folk} leave the square colder.`,
      `A public slight in ${burgName} widens an old crack.`,
      `Voices rise; no blood, but no apology either.`,
    ]),
  };
}

export function narrateWork(
  person: Person,
  burgName: string,
  rng: Rng,
  opts: NarrateOpts = {},
): LifeNarration {
  const folk = folkLabel(opts.cultureName);
  const jobLabel = jobTitle(person.job);
  const delta = opts.purseDelta ?? 0;
  const coinLine =
    delta > 0
      ? ` The ${jobLabel}'s purse grows by ¤${delta}.`
      : ` The ${jobLabel} keeps a thin purse.`;
  const item = opts.gainedItem;
  const itemLine = item ? ` A ${item.label.toLowerCase()} joins the kit.` : "";
  return {
    title: `${person.name} works as ${jobLabel} in ${burgName}`,
    body:
      pick(rng, [
        `Steady work among ${folk} fills the days and lifts standing a notch.`,
        `Hands stay busy; rumour of diligence spreads among ${folk} in ${burgName}.`,
        `A season of labour among ${folk} pays in coin and quiet pride.`,
      ]) +
      coinLine +
      itemLine,
  };
}

function jobTitle(job: Person["job"]): string {
  switch (job) {
    case "farmer":
      return "farmer";
    case "smith":
      return "smith";
    case "clerk":
      return "clerk";
    case "soldier":
      return "soldier";
    case "trader":
      return "trader";
    default:
      return "laborer";
  }
}

export function narrateDeath(
  person: Person,
  burgName: string,
  rng: Rng,
  opts: NarrateOpts = {},
): LifeNarration {
  const shock = opts.shock ?? null;
  const title =
    shock === "plague"
      ? `${person.name} succumbs in ${burgName}`
      : shock === "war"
        ? `${person.name} falls amid strife in ${burgName}`
        : shock === "famine"
          ? `${person.name} starves in ${burgName}`
          : `${person.name} dies in ${burgName}`;
  return {
    title,
    body: pick(rng, shockBodies(shock, burgName, burgName, person.name, "death")),
  };
}

export function narrateBirth(
  child: Person,
  parent: Person,
  burgName: string,
  rng: Rng,
): LifeNarration {
  return {
    title: `${child.name} is born in ${burgName}`,
    body: pick(rng, [
      `${parent.name} welcomes a new life into the household.`,
      `Kinship widens; ${child.name} joins the tale of ${burgName}.`,
      `A cradle by the hearth — another name enters the ledger.`,
    ]),
  };
}

export function narrateAgendaShift(
  person: Person,
  agenda: Agenda,
  burgName: string,
  rng: Rng,
  opts: NarrateOpts = {},
): LifeNarration {
  const shock = opts.shock ?? null;
  const label =
    agenda === "migrate"
      ? "plans a move"
      : agenda === "flee"
        ? "prepares to flee"
        : agenda === "court"
          ? "seeks company"
          : agenda === "work"
            ? "chases standing"
            : "settles in";
  const shockLine =
    shock === "war"
      ? `Smoke from the border unsettles ${burgName}; priorities shift.`
      : shock === "plague"
        ? `Sickness in the streets of ${burgName} forces a new resolve.`
        : shock === "famine"
          ? `Empty granaries in ${burgName} rewrite the year's plans.`
          : null;
  return {
    title: `${person.name} ${label}`,
    body: pick(
      rng,
      shockLine
        ? [shockLine, `Needs press harder; the old routine no longer fits.`]
        : [
            `In ${burgName}, priorities shift with the season.`,
            `Needs press harder; the old routine no longer fits.`,
            `A new resolve takes shape under ${burgName}'s roofs.`,
          ],
    ),
  };
}

function folkLabel(cultureName: string | undefined): string {
  const name = cultureName?.trim();
  return name ? `the ${name}` : "the local folk";
}

function shockBodies(
  shock: LifeShock | null,
  fromBurg: string,
  toBurg: string,
  name: string,
  mode: "migrate" | "flee" | "death",
): readonly string[] {
  if (mode === "death") {
    if (shock === "plague") {
      return [
        `Fever takes ${name}; ${fromBurg} digs another shallow grave.`,
        `The sickness that emptied the lanes claims ${name}.`,
        `Plague marks the end of ${name}'s chronicle in ${fromBurg}.`,
      ];
    }
    if (shock === "war") {
      return [
        `Steel and fire close the tale of ${name} in ${fromBurg}.`,
        `Raids leave ${fromBurg} mourning; ${name} does not rise again.`,
        `War's toll includes ${name} among the quiet dead.`,
      ];
    }
    if (shock === "famine") {
      return [
        `Hunger finishes what lean years began for ${name}.`,
        `${fromBurg}'s empty stores claim another life.`,
        `The famine year writes ${name} out of the ledger.`,
      ];
    }
    return [
      `The chronicle of ${name} ends beneath ${fromBurg}'s roofs.`,
      `Age and hardship catch up; ${fromBurg} keeps the quiet.`,
      `Mourners gather briefly, then the square moves on.`,
    ];
  }

  if (mode === "flee") {
    if (shock === "war") {
      return [
        `Raiders press the marches; ${toBurg} is the nearest shelter.`,
        `Smoke on the horizon drives ${name} toward ${toBurg}.`,
        `Loyalty yields to steel; the road to ${toBurg} is open.`,
      ];
    }
    if (shock === "plague") {
      return [
        `Sickness empties the lanes; ${name} runs for ${toBurg}.`,
        `Fear of fever outweighs home; ${toBurg} waits beyond the hills.`,
        `They abandon the sick streets of ${fromBurg} for ${toBurg}.`,
      ];
    }
    if (shock === "famine") {
      return [
        `Empty granaries push ${name} toward ${toBurg}.`,
        `Hunger outweighs loyalty; ${toBurg} still has bread.`,
        `They leave lean ${fromBurg} before the winter hardens.`,
      ];
    }
    return [
      `Fear outweighs loyalty; ${toBurg} is the nearest shelter.`,
      `Smoke and rumour push ${name} toward ${toBurg}.`,
      `They abandon unfinished business and run for ${toBurg}.`,
    ];
  }

  // migrate
  if (shock === "war") {
    return [
      `After the fighting near ${fromBurg}, better prospects in ${toBurg} win out.`,
      `Packs light once the border quietens; the road to ${toBurg} beckons.`,
      `War's aftermath makes staying feel foolish; ${toBurg} looks safer.`,
    ];
  }
  if (shock === "plague") {
    return [
      `Once the fever eases, word of healthier air in ${toBurg} proves hard to ignore.`,
      `They quit the shadowed lanes of ${fromBurg} for ${toBurg}.`,
      `A quieter burg sounds wiser after the sickness.`,
    ];
  }
  if (shock === "famine") {
    return [
      `Lean stores in ${fromBurg} send ${name} toward fuller markets in ${toBurg}.`,
      `Word of grain in ${toBurg} proves hard to ignore.`,
      `Farewells are brief; empty shelves decide the road.`,
    ];
  }
  return [
    `Packs light and takes the road before dawn.`,
    `Word of better prospects in ${toBurg} proves hard to ignore.`,
    `Farewells are brief; the road to ${toBurg} is longer.`,
  ];
}

function pick(rng: Rng, lines: readonly string[]): string {
  return lines[rng.nextInt(lines.length)]!;
}
