import type { SimEvent } from "@back-life/shared";
import { eventYearLabel } from "./eventYearLabel";
import { kindFilterLabel } from "./filterEvents";
import { jobLabel } from "./inspect";
import type { LifeChronicle } from "./lifeChronicle";

interface LifePanelProps {
  life: LifeChronicle;
  following: boolean;
  onSelectEvent: (event: SimEvent) => void;
  onSelectBurg: (burgId: number) => void;
  onSelectPerson?: (personId: number) => void;
  onToggleFollow: () => void;
  onClose: () => void;
}

/** Read-only chronicle for one followed / inspected life. */
export function LifePanel({
  life,
  following,
  onSelectEvent,
  onSelectBurg,
  onSelectPerson,
  onToggleFollow,
  onClose,
}: LifePanelProps) {
  const { person, cultureName, ties, stops, events, usedRoutes } = life;
  return (
    <section className="life-panel" aria-label={`Vie de ${person.name}`}>
      <header className="life-panel-header">
        <div>
          <h2 className="life-panel-title">{person.name}</h2>
          <p className="life-panel-sub">
            {person.age} ans · {jobLabel(person.job)} · {person.agenda}
            {cultureName ? ` · ${cultureName}` : ""}
            {" · "}
            itinéraire {stops.length} étape
            {stops.length === 1 ? "" : "s"}
            {usedRoutes ? " · routes FMG" : " · vol d’oiseau"}
          </p>
        </div>
        <div className="life-panel-actions">
          <span className="life-panel-badge">Observateur</span>
          <button
            type="button"
            className={following ? "is-active" : undefined}
            onClick={onToggleFollow}
          >
            {following ? "Ne plus suivre" : "Suivre"}
          </button>
          <button type="button" className="burg-inspect-close" onClick={onClose} aria-label="Fermer">
            ×
          </button>
        </div>
      </header>

      <dl className="life-needs">
        <div>
          <dt>Bourse</dt>
          <dd>¤{Math.round(person.purse)}</dd>
        </div>
        <div>
          <dt>Nourriture</dt>
          <dd>{Math.round(person.needs.food * 100)}%</dd>
        </div>
        <div>
          <dt>Sûreté</dt>
          <dd>{Math.round(person.needs.safety * 100)}%</dd>
        </div>
        <div>
          <dt>Lien</dt>
          <dd>{Math.round(person.needs.belonging * 100)}%</dd>
        </div>
        <div>
          <dt>Statut</dt>
          <dd>{Math.round(person.needs.status * 100)}%</dd>
        </div>
      </dl>

      {person.inventory.length > 0 ? (
        <div className="life-inventory">
          <h3>Inventaire</h3>
          <ul className="tie-list">
            {person.inventory.map((item) => (
              <li key={item.id}>{item.label}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {ties.length > 0 ? (
        <div className="life-ties">
          <h3>Relations</h3>
          <ul className="tie-list">
            {ties.map((tie) => (
              <li key={tie.otherId}>
                {onSelectPerson ? (
                  <button
                    type="button"
                    className="inspect-link"
                    onClick={() => onSelectPerson(tie.otherId)}
                  >
                    {tie.name}
                  </button>
                ) : (
                  <span>{tie.name}</span>
                )}{" "}
                <span className="meta">
                  {tie.kind} · {tie.strength}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <ol className="life-stops">
        {stops.map((stop, index) => (
          <li key={`${stop.year}-${stop.burgId}-${index}`}>
            <button
              type="button"
              className="life-stop"
              onClick={() => onSelectBurg(stop.burgId)}
            >
              <span className="life-stop-index" aria-hidden>
                {index + 1}
              </span>
              <span className="life-stop-year">An {stop.year}</span>
              <span className="life-stop-name">{stop.burgName}</span>
              <span className="life-stop-kind">{stopLabel(stop.kind)}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="life-events">
        <h3>Chronique</h3>
        {events.length === 0 ? (
          <p className="empty">Pas encore d’événement personnel.</p>
        ) : (
          <ul>
            {events.map((event) => (
              <li key={event.id}>
                <button
                  type="button"
                  className="journal-item"
                  onClick={() => onSelectEvent(event)}
                >
                  <div className="year">
                    {eventYearLabel(event)} · {kindFilterLabel(event.kind)}
                  </div>
                  <div className="title">{event.title}</div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function stopLabel(kind: LifeChronicle["stops"][number]["kind"]): string {
  switch (kind) {
    case "start":
      return "départ";
    case "migrate":
      return "migration";
    case "flee":
      return "fuite";
    default:
      return "présent";
  }
}
