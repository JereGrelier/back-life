import type { Person, RelationKind } from "@back-life/shared";

export interface RelationGraphNode {
  readonly id: number;
  readonly name: string;
}

export interface RelationGraphEdge {
  readonly fromId: number;
  readonly toId: number;
  readonly kind: RelationKind;
  readonly strength: number;
}

export interface RelationGraph {
  readonly nodes: readonly RelationGraphNode[];
  readonly edges: readonly RelationGraphEdge[];
}

/**
 * Undirected unique edges among a cohort (or a subset).
 * Only ties whose otherId is also in the node set are kept.
 */
export function buildRelationGraph(
  agents: readonly Person[],
  options: { readonly personIds?: readonly number[] } = {},
): RelationGraph {
  const subset =
    options.personIds && options.personIds.length > 0
      ? new Set(options.personIds)
      : null;
  const nodes = agents
    .filter((p) => (subset ? subset.has(p.id) : true))
    .map((p) => ({ id: p.id, name: p.name }));
  const nodeIds = new Set(nodes.map((n) => n.id));

  const seen = new Set<string>();
  const edges: RelationGraphEdge[] = [];
  for (const person of agents) {
    if (!nodeIds.has(person.id)) continue;
    for (const tie of person.ties) {
      if (!nodeIds.has(tie.otherId)) continue;
      const a = Math.min(person.id, tie.otherId);
      const b = Math.max(person.id, tie.otherId);
      const key = `${a}-${b}-${tie.kind}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({
        fromId: person.id,
        toId: tie.otherId,
        kind: tie.kind,
        strength: tie.strength,
      });
    }
  }

  return { nodes, edges };
}

/** Simple circle layout for SVG (cx, cy in 0–1). */
export function layoutRelationCircle(
  nodes: readonly RelationGraphNode[],
): ReadonlyMap<number, { readonly x: number; readonly y: number }> {
  const map = new Map<number, { readonly x: number; readonly y: number }>();
  const n = nodes.length;
  if (n === 0) return map;
  if (n === 1) {
    map.set(nodes[0]!.id, { x: 0.5, y: 0.5 });
    return map;
  }
  for (let i = 0; i < n; i += 1) {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    map.set(nodes[i]!.id, {
      x: 0.5 + 0.38 * Math.cos(angle),
      y: 0.5 + 0.38 * Math.sin(angle),
    });
  }
  return map;
}
