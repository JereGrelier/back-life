import type { Person, World } from "@back-life/shared";
import type { FollowTarget } from "./follow";
import { jobLabel } from "./inspect";

interface CohortPanelProps {
  agents: readonly Person[];
  /** Total named NPCs in the cold roster (O4). */
  rosterCount?: number;
  world: World;
  follow: FollowTarget;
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

  return (
    <aside className="cohort-panel" aria-label="Cohorte suivable">
      <div className="journal-header">
        Vies actives ({agents.length})
        {coldExtra > 0 ? (
          <span className="meta"> · +{coldExtra} dans le monde</span>
        ) : null}
        {follow ? (
          <button type="button" className="cohort-clear" onClick={onClearFollow}>
            Stop suivi
          </button>
        ) : null}
      </div>
      <ul className="cohort-list">
        {agents.map((person) => {
          const selected = selectedPersonId === person.id;
          const followed =
            follow?.kind === "person" && follow.id === person.id;
          return (
            <li key={person.id}>
              <button
                type="button"
                className={
                  selected ? "cohort-item is-selected" : followed ? "cohort-item is-followed" : "cohort-item"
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
