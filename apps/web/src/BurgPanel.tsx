import type { SimEvent } from "@back-life/shared";
import type { BurgChronicle } from "./burgChronicle";
import { eventYearLabel } from "./eventYearLabel";
import { kindFilterLabel } from "./filterEvents";
import { BurgSettlementPreview } from "./settlement/BurgSettlementPreview";

interface BurgPanelProps {
  chronicle: BurgChronicle;
  following: boolean;
  onSelectEvent: (event: SimEvent) => void;
  onSelectState?: (stateId: number) => void;
  onSelectPerson?: (personId: number) => void;
  onToggleFollow: () => void;
  onClose: () => void;
}

/** Read-only burg chronicle (B3) — mirror of LifePanel, no person needs. */
export function BurgPanel({
  chronicle,
  following,
  onSelectEvent,
  onSelectState,
  onSelectPerson,
  onToggleFollow,
  onClose,
}: BurgPanelProps) {
  const {
    burg,
    state,
    cultureName,
    populationDisplay,
    wealthDisplay,
    habitabilityDisplay,
    inspect,
    beats,
    events,
    stats,
  } = chronicle;

  return (
    <section className="life-panel burg-panel" aria-label={`Burg ${burg.name}`}>
      <header className="life-panel-header">
        <div>
          <h2 className="life-panel-title">{burg.name}</h2>
          <p className="life-panel-sub">
            {burg.capital ? "Capitale" : "Burg"}
            {cultureName ? ` · ${cultureName}` : ""}
            {" · "}
            chronique · {events.length} événement
            {events.length === 1 ? "" : "s"}
            {stats.arrivalCount + stats.departureCount > 0
              ? ` · ${stats.arrivalCount} arrivée${stats.arrivalCount === 1 ? "" : "s"} · ${stats.departureCount} départ${stats.departureCount === 1 ? "" : "s"}`
              : ""}
          </p>
        </div>
        <div className="life-panel-actions">
          <span className="life-panel-badge">Burg</span>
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
          <dt>Population</dt>
          <dd>{populationDisplay}</dd>
        </div>
        <div>
          <dt>Richesse</dt>
          <dd>{wealthDisplay}</dd>
        </div>
        <div>
          <dt>Pays</dt>
          <dd>
            {state ? (
              onSelectState ? (
                <button
                  type="button"
                  className="inspect-link"
                  onClick={() => onSelectState(state.id)}
                >
                  <span className="swatch" style={{ background: state.color }} />
                  {state.name}
                </button>
              ) : (
                <>
                  <span className="swatch" style={{ background: state.color }} />
                  {state.name}
                </>
              )
            ) : (
              "—"
            )}
          </dd>
        </div>
        {habitabilityDisplay ? (
          <div>
            <dt>Habitabilité</dt>
            <dd>{habitabilityDisplay}</dd>
          </div>
        ) : null}
      </dl>

      <BurgSettlementPreview
        burg={burg}
        mapSeed={inspect.mapSeed}
        populationRate={inspect.populationRate}
      />

      <div className="life-ties">
        <h3>Vies présentes</h3>
        {inspect.residents.length === 0 ? (
          <p className="empty">
            Aucune vie active ici
            {inspect.coldResidentCount > 0
              ? ` (+${inspect.coldResidentCount} froides)`
              : ""}
            .
          </p>
        ) : (
          <ul className="tie-list">
            {inspect.residents.map((resident) => (
              <li key={resident.id}>
                {onSelectPerson ? (
                  <button
                    type="button"
                    className="inspect-link"
                    onClick={() => onSelectPerson(resident.id)}
                  >
                    {resident.name}
                  </button>
                ) : (
                  <span>{resident.name}</span>
                )}{" "}
                <span className="meta">
                  {resident.age} ans · {resident.agendaLabel}
                </span>
              </li>
            ))}
          </ul>
        )}
        {inspect.coldResidentCount > 0 && inspect.residents.length > 0 ? (
          <p className="meta">+{inspect.coldResidentCount} vies froides dans ce burg</p>
        ) : null}
      </div>

      {beats.length > 0 ? (
        <ol className="life-stops">
          {beats.map((beat, index) => (
            <li key={`${beat.eventId ?? beat.year}-${beat.kind}-${index}`}>
              <div className="life-stop">
                <span className="life-stop-index" aria-hidden>
                  {index + 1}
                </span>
                <span className="life-stop-year">
                  {eventYearLabel({ year: beat.year, season: beat.season })}
                </span>
                <span className="life-stop-name">{beat.label}</span>
                <span className="life-stop-kind">
                  {beat.kind === "arrival" ? "arrivée" : "départ"}
                </span>
              </div>
            </li>
          ))}
        </ol>
      ) : null}

      <div className="life-events">
        <h3>Chronique</h3>
        {events.length === 0 ? (
          <p className="empty">Pas encore d’événement lié à ce burg.</p>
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
