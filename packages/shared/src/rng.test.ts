import { describe, expect, it } from "vitest";
import { createRng } from "./rng.js";

describe("createRng", () => {
  it("is deterministic for the same seed", () => {
    const a = createRng("poc");
    const b = createRng("poc");
    const seqA = Array.from({ length: 8 }, () => a.next());
    const seqB = Array.from({ length: 8 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it("diverges for different seeds", () => {
    const a = createRng("a");
    const b = createRng("b");
    expect(a.next()).not.toBe(b.next());
  });

  it("roundtrips opaque state", () => {
    const a = createRng("state");
    a.next();
    a.nextInt(10);
    const frozen = a.getState();
    const nextA = a.next();

    const b = createRng("state");
    b.setState(frozen);
    expect(b.next()).toBe(nextA);
  });
});
