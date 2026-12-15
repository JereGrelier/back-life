import { assertPerson } from "./agents.js";
import type { ColdNpc, Person, World } from "./world.js";

export type LoreIssue = {
  readonly code:
    | "missing_burg"
    | "orphan_tie"
    | "kin_age"
    | "future_event"
    | "bad_birth_year";
  readonly message: string;
};

export type LoreCheckOptions = {
  readonly agents?: readonly Person[];
  readonly roster?: readonly ColdNpc[];
  /** When true, throw on first issue (default). */
  readonly throwOnIssue?: boolean;
};

/**
 * Thin Lore Doctor: structural consistency of people, ties, and journal refs.
 * No army UI — sim/dev guard only.
 */
export function checkLore(
  world: World,
  options: LoreCheckOptions = {},
): readonly LoreIssue[] {
  const agents = options.agents ?? [];
  const roster = options.roster ?? [];
  const throwOnIssue = options.throwOnIssue !== false;
  const issues: LoreIssue[] = [];

  const burgIds = new Set(world.burgs.map((b) => b.id));
  const knownIds = new Set<number>([
    ...agents.map((a) => a.id),
    ...roster.map((c) => c.id),
  ]);

  /** Orphan ties happen when hot LOD drops a partner before roster sync — soft only. */
  const hardCodes = new Set<LoreIssue["code"]>([
    "missing_burg",
    "kin_age",
    "future_event",
    "bad_birth_year",
  ]);

  const push = (issue: LoreIssue): void => {
    issues.push(issue);
    if (throwOnIssue && hardCodes.has(issue.code)) {
      throw new Error(`Lore: ${issue.code} — ${issue.message}`);
    }
  };

  for (const person of agents) {
    assertPerson(person);
    if (!burgIds.has(person.burgId)) {
      push({
        code: "missing_burg",
        message: `Person ${person.id} burgId ${person.burgId} missing`,
      });
    }
    for (const tie of person.ties) {
      if (!knownIds.has(tie.otherId)) {
        push({
          code: "orphan_tie",
          message: `Person ${person.id} ties to unknown ${tie.otherId}`,
        });
      }
      if (tie.kind === "kin") {
        const other =
          agents.find((a) => a.id === tie.otherId) ??
          null;
        if (other && person.age === 0 && other.age <= person.age) {
          push({
            code: "kin_age",
            message: `Newborn ${person.id} kin to ${other.id} with age ${other.age}`,
          });
        }
      }
    }
  }

  for (const cold of roster) {
    if (!burgIds.has(cold.burgId)) {
      push({
        code: "missing_burg",
        message: `Roster ${cold.id} burgId ${cold.burgId} missing`,
      });
    }
    if (cold.birthYear > world.meta.year) {
      push({
        code: "bad_birth_year",
        message: `Roster ${cold.id} birthYear ${cold.birthYear} > world year ${world.meta.year}`,
      });
    }
  }

  for (const event of world.events) {
    if (event.year > world.meta.year) {
      push({
        code: "future_event",
        message: `Event ${event.id} year ${event.year} > world ${world.meta.year}`,
      });
    }
  }

  return issues;
}

/** Assert lore; throws on first issue. */
export function assertLore(
  world: World,
  agents: readonly Person[] = [],
  roster: readonly ColdNpc[] = [],
): void {
  checkLore(world, { agents, roster, throwOnIssue: true });
}
