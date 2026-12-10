import type { SimEvent } from "@back-life/shared";
import { useEffect, useRef } from "react";
import {
  JOURNAL_KIND_FILTERS,
  kindFilterLabel,
  type KindFilter,
} from "./filterEvents";

interface EventJournalProps {
  events: readonly SimEvent[];
  selectedId: string | null;
  kindFilter: KindFilter;
  inspectScoped: boolean;
  onKindFilter: (kind: KindFilter) => void;
  onSelect: (event: SimEvent) => void;
}

export function EventJournal({
  events,
  selectedId,
  kindFilter,
  inspectScoped,
  onKindFilter,
  onSelect,
}: EventJournalProps) {
  const newestFirst = [...events].reverse();
  const selectedRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selectedId]);

  return (
    <aside className="side-panel">
      <div className="journal-header">
        Journal ({events.length})
        {inspectScoped ? <span className="journal-scope"> · fiche</span> : null}
      </div>
      <div className="journal-filters" role="toolbar" aria-label="Filtrer le journal">
        {JOURNAL_KIND_FILTERS.map((kind) => (
          <button
            key={kind}
            type="button"
            className={kindFilter === kind ? "is-active" : undefined}
            aria-pressed={kindFilter === kind}
            onClick={() => onKindFilter(kind)}
          >
            {kindFilterLabel(kind)}
          </button>
        ))}
      </div>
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
                  ref={selected ? selectedRef : undefined}
                  className={selected ? "journal-item is-selected" : "journal-item"}
                  onClick={() => onSelect(event)}
                >
                  <div className="year">
                    An {event.year} · {kindFilterLabel(event.kind)}
                  </div>
                  <div className="title">{event.title}</div>
                  {selected && event.body ? (
                    <div className="body">{event.body}</div>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
