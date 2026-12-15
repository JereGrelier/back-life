import { describe, expect, it } from "vitest";
import {
  EMPTY_FOLLOW,
  MAX_FOLLOW_PERSONS,
  followLabel,
  isFollowing,
  isFollowingPerson,
  normalizeFollowState,
  primaryFollowPersonId,
  toggleBurgFollow,
  togglePersonFollow,
} from "./follow";

describe("follow multi-state", () => {
  it("starts empty", () => {
    expect(isFollowing(EMPTY_FOLLOW)).toBe(false);
    expect(primaryFollowPersonId(EMPTY_FOLLOW)).toBeNull();
  });

  it("toggles persons additively", () => {
    const a = togglePersonFollow(EMPTY_FOLLOW, 1);
    const b = togglePersonFollow(a, 2);
    expect(b.personIds).toEqual([1, 2]);
    expect(isFollowingPerson(b, 1)).toBe(true);
    expect(primaryFollowPersonId(b)).toBe(2);
    const c = togglePersonFollow(b, 1);
    expect(c.personIds).toEqual([2]);
  });

  it("toggles burg independently of persons", () => {
    const withPeople = togglePersonFollow(EMPTY_FOLLOW, 3);
    const withBurg = toggleBurgFollow(withPeople, 9);
    expect(withBurg).toEqual({ personIds: [3], burgId: 9 });
    expect(toggleBurgFollow(withBurg, 9).burgId).toBeNull();
  });

  it("normalizes legacy single follow", () => {
    expect(normalizeFollowState({ kind: "person", id: 7 })).toEqual({
      personIds: [7],
      burgId: null,
    });
    expect(normalizeFollowState({ kind: "burg", id: 4 })).toEqual({
      personIds: [],
      burgId: 4,
    });
  });

  it("normalizes new shape", () => {
    expect(
      normalizeFollowState({ personIds: [1, 2], burgId: 5 }),
    ).toEqual({ personIds: [1, 2], burgId: 5 });
  });

  it("labels multi-follow", () => {
    const names = new Map([[1, "Ada"]]);
    expect(followLabel({ personIds: [1], burgId: null }, { personNames: names })).toBe(
      "Suivi · Ada",
    );
    expect(
      followLabel({ personIds: [1, 2], burgId: null }, { personNames: names }),
    ).toBe("Suivis · 2 vies");
  });

  it("caps person follows at MAX_FOLLOW_PERSONS", () => {
    let state = EMPTY_FOLLOW;
    for (let id = 1; id <= MAX_FOLLOW_PERSONS + 3; id += 1) {
      state = togglePersonFollow(state, id);
    }
    expect(state.personIds).toHaveLength(MAX_FOLLOW_PERSONS);
    expect(state.personIds).not.toContain(MAX_FOLLOW_PERSONS + 1);
  });
});
