import { describe, expect, it } from "vitest";
import { createMemoryKv } from "./kvStore";

describe("createMemoryKv", () => {
  it("roundtrips values", async () => {
    const kv = createMemoryKv();
    expect(await kv.get("a")).toBeUndefined();
    await kv.set("a", { n: 1 });
    expect(await kv.get("a")).toEqual({ n: 1 });
    await kv.delete("a");
    expect(await kv.get("a")).toBeUndefined();
  });
});
