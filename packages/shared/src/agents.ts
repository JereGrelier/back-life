import type { Needs, Person, Relation } from "./world.js";

export function clampNeed(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

export function assertNeeds(needs: Needs): void {
  for (const key of ["food", "safety", "belonging", "status"] as const) {
    const v = needs[key];
    if (!Number.isFinite(v) || v < 0 || v > 1) {
      throw new Error(`Invalid need ${key}: ${v}`);
    }
  }
}

export function assertPerson(person: Person): void {
  if (!Number.isFinite(person.id) || person.id <= 0) {
    throw new Error(`Invalid person id: ${person.id}`);
  }
  if (!person.name.trim()) {
    throw new Error(`Person ${person.id} has empty name`);
  }
  if (!Number.isFinite(person.burgId) || person.burgId <= 0) {
    throw new Error(`Person ${person.id} invalid burgId`);
  }
  if (!Number.isFinite(person.age) || person.age < 0) {
    throw new Error(`Person ${person.id} invalid age`);
  }
  assertNeeds(person.needs);
  for (const tie of person.ties) {
    assertRelation(tie, person.id);
  }
}

export function assertRelation(tie: Relation, selfId: number): void {
  if (!Number.isFinite(tie.otherId) || tie.otherId <= 0 || tie.otherId === selfId) {
    throw new Error(`Invalid relation otherId: ${tie.otherId}`);
  }
  if (!Number.isFinite(tie.strength) || tie.strength < -1 || tie.strength > 1) {
    throw new Error(`Invalid relation strength: ${tie.strength}`);
  }
}

export function assertCohort(agents: readonly Person[]): void {
  const seen = new Set<number>();
  for (const person of agents) {
    assertPerson(person);
    if (seen.has(person.id)) {
      throw new Error(`Duplicate person id: ${person.id}`);
    }
    seen.add(person.id);
  }
}
