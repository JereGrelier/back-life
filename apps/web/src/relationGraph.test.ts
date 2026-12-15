import { describe, expect, it } from "vitest";
import { buildRelationGraph, layoutRelationCircle } from "./relationGraph";
import type { Person } from "@back-life/shared";

function person(
  id: number,
  name: string,
  ties: Person["ties"] = [],
): Person {
  return {
    id,
    name,
    burgId: 1,
    age: 20,
    cultureId: 0,
    needs: { food: 0.5, safety: 0.5, belonging: 0.5, status: 0.5 },
    agenda: "stay",
    ties,
    job: "farmer",
    purse: 0,
    inventory: [],
  };
}

describe("relationGraph", () => {
  it("keeps undirected unique edges within subset", () => {
    const agents = [
      person(1, "A", [{ otherId: 2, kind: "friend", strength: 0.5 }]),
      person(2, "B", [{ otherId: 1, kind: "friend", strength: 0.5 }]),
      person(3, "C", [{ otherId: 1, kind: "rival", strength: -0.4 }]),
    ];
    const graph = buildRelationGraph(agents, { personIds: [1, 2] });
    expect(graph.nodes.map((n) => n.id)).toEqual([1, 2]);
    expect(graph.edges).toHaveLength(1);
    expect(graph.edges[0]!.kind).toBe("friend");
  });

  it("layouts nodes on a circle", () => {
    const nodes = [
      { id: 1, name: "A" },
      { id: 2, name: "B" },
      { id: 3, name: "C" },
    ];
    const layout = layoutRelationCircle(nodes);
    expect(layout.size).toBe(3);
    const a = layout.get(1)!;
    expect(a.x).toBeCloseTo(0.5, 5);
    expect(a.y).toBeLessThan(0.5);
  });
});
