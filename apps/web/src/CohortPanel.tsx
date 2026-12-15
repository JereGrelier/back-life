import type { Person, World } from "@back-life/shared";
import {
  isFollowing,
  isFollowingPerson,
  type FollowState,
} from "./follow";
import { jobLabel } from "./inspect";
import {
  buildRelationGraph,
  layoutRelationCircle,
} from "./relationGraph";

interface CohortPanelProps {
  agents: readonly Person[];
  /** Total named NPCs in the cold roster (O4). */
  rosterCount?: number;
  world: World;
  follow: FollowState;
  selectedPersonId: number | null;
  onSelectPerson: (personId: number) => void;
  onFollowPerson: (personId: number) => void;
  onClearFollow: () => void;
}

export function CohortPanel({
  agents,
  rosterCount = 0,
  world,
  follow,
  selectedPersonId,
  onSelectPerson,
  onFollowPerson,
  onClearFollow,
}: CohortPanelProps) {
  if (agents.length === 0) return null;
  const burgName = (id: number) => world.burgs.find((b) => b.id === id)?.name ?? `#${id}`;
  const coldExtra = Math.max(0, rosterCount - agents.length);
  const followActive = isFollowing(follow);
  const graphIds =
    follow.personIds.length > 0 ? follow.personIds : agents.slice(0, 12).map((a) => a.id);
  const graph = buildRelationGraph(agents, { personIds: graphIds });
  const layout = layoutRelationCircle(graph.nodes);

  return (
    <aside className="cohort-panel" aria-label="Cohorte suivable">
      <div className="journal-header">
        Vies actives ({agents.length})
        {coldExtra > 0 ? (
          <span className="meta"> · +{coldExtra} dans le monde</span>
        ) : null}
        {follow.personIds.length > 0 ? (
          <span className="meta"> · Suivis {follow.personIds.length}</span>
        ) : null}
        {followActive ? (
          <button type="button" className="cohort-clear" onClick={onClearFollow}>
            Stop suivi
          </button>
        ) : null}
      </div>
      {graph.nodes.length >= 2 ? (
        <RelationGraphSvg
          graph={graph}
          layout={layout}
          followedIds={follow.personIds}
          onSelect={onSelectPerson}
        />
      ) : null}
      <ul className="cohort-list">
        {agents.map((person) => {
          const selected = selectedPersonId === person.id;
          const followed = isFollowingPerson(follow, person.id);
          return (
            <li key={person.id}>
              <button
                type="button"
                className={
                  selected
                    ? "cohort-item is-selected"
                    : followed
                      ? "cohort-item is-followed"
                      : "cohort-item"
                }
                onClick={() => onSelectPerson(person.id)}
              >
                <span className="cohort-name">{person.name}</span>
                <span className="meta">
                  {jobLabel(person.job)} · {burgName(person.burgId)} · {person.agenda}
                </span>
              </button>
              <button
                type="button"
                className={followed ? "is-active cohort-follow" : "cohort-follow"}
                aria-pressed={followed}
                onClick={() => onFollowPerson(person.id)}
              >
                {followed ? "Suivi" : "Suivre"}
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

function RelationGraphSvg({
  graph,
  layout,
  followedIds,
  onSelect,
}: {
  graph: ReturnType<typeof buildRelationGraph>;
  layout: ReturnType<typeof layoutRelationCircle>;
  followedIds: readonly number[];
  onSelect: (id: number) => void;
}) {
  const w = 220;
  const h = 140;
  const followed = new Set(followedIds);
  const strokeFor = (kind: string) => {
    if (kind === "rival") return "var(--danger, #e07060)";
    if (kind === "kin") return "var(--follow, #7cbc6e)";
    return "var(--life, #5eb8c7)";
  };

  return (
    <svg
      className="relation-graph"
      width="100%"
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label="Graphe de relations de la cohorte"
    >
      {graph.edges.map((edge) => {
        const a = layout.get(edge.fromId);
        const b = layout.get(edge.toId);
        if (!a || !b) return null;
        return (
          <line
            key={`${edge.fromId}-${edge.toId}-${edge.kind}`}
            x1={a.x * w}
            y1={a.y * h}
            x2={b.x * w}
            y2={b.y * h}
            stroke={strokeFor(edge.kind)}
            strokeWidth={1 + Math.abs(edge.strength)}
            opacity={0.75}
          />
        );
      })}
      {graph.nodes.map((node) => {
        const p = layout.get(node.id);
        if (!p) return null;
        const isFollowed = followed.has(node.id);
        return (
          <g
            key={node.id}
            style={{ cursor: "pointer" }}
            onClick={() => onSelect(node.id)}
          >
            <circle
              cx={p.x * w}
              cy={p.y * h}
              r={isFollowed ? 7 : 5}
              fill={isFollowed ? "var(--accent, #d4a35c)" : "var(--panel-2, #243447)"}
              stroke="var(--line, #33485c)"
            />
            <text
              x={p.x * w}
              y={p.y * h + 16}
              textAnchor="middle"
              fill="var(--muted, #9aabbc)"
              fontSize={9}
            >
              {node.name.length > 10 ? `${node.name.slice(0, 9)}…` : node.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
