import type { Agenda, Person, Rng } from "@back-life/shared";

export interface LifeNarration {
  readonly title: string;
  readonly body: string;
}

export function narrateMigrate(
  person: Person,
  fromBurg: string,
  toBurg: string,
  rng: Rng,
): LifeNarration {
  return {
    title: `${person.name} leaves ${fromBurg} for ${toBurg}`,
    body: pick(rng, [
      `Packs light and takes the road before dawn.`,
      `Word of better prospects in ${toBurg} proves hard to ignore.`,
      `Farewells are brief; the road to ${toBurg} is longer.`,
    ]),
  };
}

export function narrateFlee(
  person: Person,
  fromBurg: string,
  toBurg: string,
  rng: Rng,
): LifeNarration {
  return {
    title: `${person.name} flees ${fromBurg}`,
    body: pick(rng, [
      `Fear outweighs loyalty; ${toBurg} is the nearest shelter.`,
      `Smoke and rumour push ${person.name} toward ${toBurg}.`,
      `They abandon unfinished business and run for ${toBurg}.`,
    ]),
  };
}

export function narrateMeet(
  a: Person,
  b: Person,
  burgName: string,
  kind: "friend" | "rival",
  rng: Rng,
): LifeNarration {
  if (kind === "rival") {
    return {
      title: `${a.name} and ${b.name} clash in ${burgName}`,
      body: pick(rng, [
        `A sharp word in the square sours into lasting rivalry.`,
        `Pride meets pride; neither yields.`,
        `Trade talk turns bitter between them.`,
      ]),
    };
  }
  return {
    title: `${a.name} befriends ${b.name}`,
    body: pick(rng, [
      `Shared labour in ${burgName} softens strangers into allies.`,
      `An evening by the fire seals a quiet friendship.`,
      `They find common cause and keep each other's counsel.`,
    ]),
  };
}

export function narrateWork(person: Person, burgName: string, rng: Rng): LifeNarration {
  return {
    title: `${person.name} digs in at ${burgName}`,
    body: pick(rng, [
      `Steady work fills the days and lifts standing a notch.`,
      `Hands stay busy; rumour of diligence spreads.`,
      `A season of labour pays in coin and quiet pride.`,
    ]),
  };
}

export function narrateDeath(
  person: Person,
  burgName: string,
  rng: Rng,
): LifeNarration {
  return {
    title: `${person.name} dies in ${burgName}`,
    body: pick(rng, [
      `The chronicle of ${person.name} ends beneath ${burgName}'s roofs.`,
      `Age and hardship catch up; ${burgName} keeps the quiet.`,
      `Mourners gather briefly, then the square moves on.`,
    ]),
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
): LifeNarration {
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
  return {
    title: `${person.name} ${label}`,
    body: pick(rng, [
      `In ${burgName}, priorities shift with the season.`,
      `Needs press harder; the old routine no longer fits.`,
      `A new resolve takes shape under ${burgName}'s roofs.`,
    ]),
  };
}

function pick(rng: Rng, lines: readonly string[]): string {
  return lines[rng.nextInt(lines.length)]!;
}
