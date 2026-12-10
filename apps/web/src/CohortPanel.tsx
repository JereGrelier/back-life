import type { Person, World } from "@back-life/shared";
import type { FollowTarget } from "./follow";

interface CohortPanelProps {
  agents: readonly Person[];
  world: World;
  follow: FollowTarget;
  selectedPersonId: number | null;
  onSelectPerson: (personId: number) => void;
  onFollowPerson: (personId: number) => void;
  onClearFollow: () => void;
}

export function CohortPanel({
  agents,
  world,
  follow,
  selectedPersonId,
  onSelectPerson,
  onFollowPerson,
  onClearFollow,
}: CohortPanelProps) {
  if (agents.length === 0) return null;
  const burgName = (id: number) => world.burgs.find((b) => b.id === id)?.name ?? `#${id}`;

  return (
    <aside className="cohort-panel" aria-label="Cohorte suivable">
      <div className="journal-header">
        Vies ({agents.length})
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
                  {burgName(person.burgId)} · {person.agenda}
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
