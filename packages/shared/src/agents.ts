import {
  JOBS,
  MAX_INVENTORY,
  type ColdNpc,
  type InventoryItem,
  type Job,
  type Needs,
  type Person,
  type Relation,
} from "./world.js";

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

export function isJob(value: unknown): value is Job {
  return typeof value === "string" && (JOBS as readonly string[]).includes(value);
}

export function assertInventory(items: readonly InventoryItem[], personId: number): void {
  if (items.length > MAX_INVENTORY) {
    throw new Error(`Person ${personId} inventory exceeds ${MAX_INVENTORY}`);
  }
  for (const item of items) {
    if (!item.id.trim() || !item.label.trim() || !item.kind.trim()) {
      throw new Error(`Person ${personId} has invalid inventory item`);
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
  if (!isJob(person.job)) {
    throw new Error(`Person ${person.id} invalid job: ${String(person.job)}`);
  }
  if (!Number.isFinite(person.purse) || person.purse < 0) {
    throw new Error(`Person ${person.id} invalid purse`);
  }
  assertInventory(person.inventory, person.id);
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

/**
 * Fill O1 fields missing from older P1 session blobs.
 * Returns null if the row cannot be coerced into a Person.
 */
export function coercePerson(raw: unknown): Person | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Partial<Person> & {
    needs?: Needs;
    ties?: Relation[];
    inventory?: InventoryItem[];
  };
  if (typeof row.id !== "number" || !Number.isFinite(row.id) || row.id <= 0) return null;
  if (typeof row.name !== "string" || !row.name.trim()) return null;
  if (typeof row.burgId !== "number" || row.burgId <= 0) return null;
  if (typeof row.age !== "number" || row.age < 0) return null;
  if (!row.needs) return null;

  const job: Job = isJob(row.job) ? row.job : "laborer";
  const purse =
    typeof row.purse === "number" && Number.isFinite(row.purse) && row.purse >= 0
      ? row.purse
      : 0;
  const inventory = Array.isArray(row.inventory)
    ? row.inventory
        .filter(
          (item): item is InventoryItem =>
            !!item &&
            typeof item === "object" &&
            typeof (item as InventoryItem).id === "string" &&
            typeof (item as InventoryItem).label === "string" &&
            typeof (item as InventoryItem).kind === "string",
        )
        .slice(0, MAX_INVENTORY)
    : [];

  const person: Person = {
    id: row.id,
    name: row.name,
    burgId: row.burgId,
    age: row.age,
    cultureId: typeof row.cultureId === "number" ? row.cultureId : 0,
    needs: row.needs,
    agenda: row.agenda ?? "stay",
    ties: Array.isArray(row.ties) ? row.ties : [],
    job,
    purse,
    inventory,
  };

  try {
    assertPerson(person);
    return person;
  } catch {
    return null;
  }
}

export function coerceCohort(raw: unknown): readonly Person[] {
  if (!Array.isArray(raw)) return [];
  const out: Person[] = [];
  const seen = new Set<number>();
  for (const row of raw) {
    const person = coercePerson(row);
    if (!person || seen.has(person.id)) continue;
    seen.add(person.id);
    out.push(person);
  }
  return out;
}

export function coerceColdNpc(raw: unknown): ColdNpc | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Partial<ColdNpc>;
  if (typeof row.id !== "number" || !Number.isFinite(row.id) || row.id <= 0) return null;
  if (typeof row.name !== "string" || !row.name.trim()) return null;
  if (typeof row.burgId !== "number" || row.burgId <= 0) return null;
  if (typeof row.cultureId !== "number" || !Number.isFinite(row.cultureId)) return null;
  if (!isJob(row.job)) return null;
  if (typeof row.birthYear !== "number" || !Number.isFinite(row.birthYear)) return null;
  return {
    id: row.id,
    name: row.name,
    burgId: row.burgId,
    cultureId: row.cultureId,
    job: row.job,
    birthYear: Math.trunc(row.birthYear),
  };
}

export function coerceRoster(raw: unknown): readonly ColdNpc[] {
  if (!Array.isArray(raw)) return [];
  const out: ColdNpc[] = [];
  const seen = new Set<number>();
  for (const row of raw) {
    const npc = coerceColdNpc(row);
    if (!npc || seen.has(npc.id)) continue;
    seen.add(npc.id);
    out.push(npc);
  }
  return out;
}
