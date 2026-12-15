/** Multi-follow state: many persons + optional single burg. */
export type FollowState = {
  readonly personIds: readonly number[];
  readonly burgId: number | null;
};

/** @deprecated Prefer FollowState — kept for migration docs only. */
export type FollowTarget =
  | { readonly kind: "person"; readonly id: number }
  | { readonly kind: "burg"; readonly id: number }
  | null;

export const EMPTY_FOLLOW: FollowState = Object.freeze({
  personIds: Object.freeze([]) as readonly number[],
  burgId: null,
});

/** Soft UI/hot budget — well under HOT_MAX (80) so co-burg fill still fits. */
export const MAX_FOLLOW_PERSONS = 12;

export function isFollowing(follow: FollowState): boolean {
  return follow.personIds.length > 0 || follow.burgId != null;
}

export function isFollowingPerson(follow: FollowState, personId: number): boolean {
  return follow.personIds.includes(personId);
}

export function togglePersonFollow(
  follow: FollowState,
  personId: number,
): FollowState {
  if (follow.personIds.includes(personId)) {
    return {
      personIds: follow.personIds.filter((id) => id !== personId),
      burgId: follow.burgId,
    };
  }
  if (follow.personIds.length >= MAX_FOLLOW_PERSONS) {
    return follow;
  }
  return {
    personIds: [...follow.personIds, personId],
    burgId: follow.burgId,
  };
}

export function toggleBurgFollow(follow: FollowState, burgId: number): FollowState {
  return {
    personIds: follow.personIds,
    burgId: follow.burgId === burgId ? null : burgId,
  };
}

export function clearFollow(): FollowState {
  return EMPTY_FOLLOW;
}

/** Primary person for LifePanel: last followed, else null. */
export function primaryFollowPersonId(follow: FollowState): number | null {
  if (follow.personIds.length === 0) return null;
  return follow.personIds[follow.personIds.length - 1] ?? null;
}

export function followLabel(
  follow: FollowState,
  names: {
    personNames?: ReadonlyMap<number, string>;
    burgName?: string;
  },
): string | null {
  if (!isFollowing(follow)) return null;
  const parts: string[] = [];
  if (follow.personIds.length === 1) {
    const id = follow.personIds[0]!;
    const name = names.personNames?.get(id);
    parts.push(name ? `Suivi · ${name}` : `Suivi · #${id}`);
  } else if (follow.personIds.length > 1) {
    parts.push(`Suivis · ${follow.personIds.length} vies`);
  }
  if (follow.burgId != null) {
    parts.push(
      names.burgName
        ? `burg ${names.burgName}`
        : `burg #${follow.burgId}`,
    );
  }
  return parts.join(" · ");
}

/**
 * Accept legacy `{ kind, id }` and new `{ personIds, burgId }`.
 */
export function normalizeFollowState(raw: unknown): FollowState {
  if (!raw || typeof raw !== "object") return EMPTY_FOLLOW;
  const obj = raw as {
    kind?: string;
    id?: number;
    personIds?: unknown;
    burgId?: unknown;
  };

  if (obj.kind === "person" && typeof obj.id === "number" && obj.id > 0) {
    return { personIds: [obj.id], burgId: null };
  }
  if (obj.kind === "burg" && typeof obj.id === "number" && obj.id > 0) {
    return { personIds: [], burgId: obj.id };
  }

  const personIds = Array.isArray(obj.personIds)
    ? obj.personIds.filter(
        (id): id is number => typeof id === "number" && Number.isFinite(id) && id > 0,
      )
    : [];
  const burgId =
    typeof obj.burgId === "number" && Number.isFinite(obj.burgId) && obj.burgId > 0
      ? obj.burgId
      : null;
  return { personIds, burgId };
}
