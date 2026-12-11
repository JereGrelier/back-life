import type { SimEvent } from "@back-life/shared";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  JOURNAL_KIND_FILTERS,
  kindFilterLabel,
  type KindFilter,
} from "./filterEvents";
import { eventYearLabel } from "./eventYearLabel";
import { virtualWindow } from "./virtualWindow";

const ROW_HEIGHT = 58;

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
  const newestFirst = useMemo(() => [...events].reverse(), [events]);
  const selected = useMemo(
    () => (selectedId ? (newestFirst.find((e) => e.id === selectedId) ?? null) : null),
    [newestFirst, selectedId],
  );

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const sync = () => {
      setScrollTop(el.scrollTop);
      setViewportHeight(el.clientHeight);
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [newestFirst.length]);

  useEffect(() => {
    if (!selectedId || !scrollerRef.current) return;
    const index = newestFirst.findIndex((e) => e.id === selectedId);
    if (index < 0) return;
    const el = scrollerRef.current;
    const top = index * ROW_HEIGHT;
    const bottom = top + ROW_HEIGHT;
    if (top < el.scrollTop) {
      el.scrollTo({ top, behavior: "smooth" });
    } else if (bottom > el.scrollTop + el.clientHeight) {
      el.scrollTo({ top: bottom - el.clientHeight, behavior: "smooth" });
    }
  }, [selectedId, newestFirst]);

  const win = virtualWindow({
    count: newestFirst.length,
    rowHeight: ROW_HEIGHT,
    scrollTop,
    viewportHeight,
    overscan: 8,
  });
  const slice = newestFirst.slice(win.start, win.end);

  return (
    <aside className="side-panel journal-panel">
      <div className="journal-header">
        <div className="journal-header-main">
          <span className="journal-title">Journal</span>
          <span className="journal-count">{events.length}</span>
          {inspectScoped ? <span className="journal-scope">filtré</span> : null}
        </div>
      </div>

      <div className="journal-filters" role="toolbar" aria-label="Filtrer le journal">
        {JOURNAL_KIND_FILTERS.map((kind) => (
          <button
            key={kind}
            type="button"
            className={kindFilter === kind ? `is-active kind-${kind}` : `kind-${kind}`}
            aria-pressed={kindFilter === kind}
            onClick={() => onKindFilter(kind)}
          >
            {kindFilterLabel(kind)}
          </button>
        ))}
      </div>

      {selected ? (
        <article className={`journal-reading kind-${selected.kind}`} aria-live="polite">
          <div className="journal-reading-meta">
            <span>{eventYearLabel(selected)}</span>
            <span className="journal-kind-chip">{kindFilterLabel(selected.kind)}</span>
          </div>
          <h3 className="journal-reading-title">{selected.title}</h3>
          {selected.body ? <p className="journal-reading-body">{selected.body}</p> : null}
        </article>
      ) : null}

      {newestFirst.length === 0 ? (
        <p className="empty">Aucun événement pour l’instant. Lance la simulation.</p>
      ) : (
        <div
          className="journal-scroller"
          ref={scrollerRef}
          onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
          role="list"
          aria-label="Événements"
        >
          <div className="journal-spacer" style={{ height: win.totalHeight }}>
            <div className="journal-window" style={{ transform: `translateY(${win.offsetY}px)` }}>
              {slice.map((event) => {
                const isSelected = event.id === selectedId;
                return (
                  <button
                    key={event.id}
                    type="button"
                    role="listitem"
                    className={
                      isSelected
                        ? `journal-row is-selected kind-${event.kind}`
                        : `journal-row kind-${event.kind}`
                    }
                    style={{ height: ROW_HEIGHT }}
                    onClick={() => onSelect(event)}
                  >
                    <span className="journal-row-rail" aria-hidden />
                    <span className="journal-row-main">
                      <span className="journal-row-meta">
                        <span className="journal-row-year">{eventYearLabel(event)}</span>
                        <span className="journal-row-kind">{kindFilterLabel(event.kind)}</span>
                      </span>
                      <span className="journal-row-title">{event.title}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
