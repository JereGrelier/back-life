import type { SimEvent } from "@back-life/shared";

interface EventJournalProps {
  events: readonly SimEvent[];
  selectedId: string | null;
  onSelect: (event: SimEvent) => void;
}

export function EventJournal({ events, selectedId, onSelect }: EventJournalProps) {
  const newestFirst = [...events].reverse();

  return (
    <aside className="side-panel">
      <div className="journal-header">Journal ({events.length})</div>
      {newestFirst.length === 0 ? (
        <p className="empty">Aucun événement pour l’instant. Lance la simulation.</p>
      ) : (
        <ul className="journal">
          {newestFirst.map((event) => {
            const selected = event.id === selectedId;
            return (
              <li key={event.id}>
                <button
                  type="button"
                  className={selected ? "journal-item is-selected" : "journal-item"}
                  onClick={() => onSelect(event)}
                >
                  <div className="year">
                    An {event.year} · {event.kind}
                  </div>
                  <div className="title">{event.title}</div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
