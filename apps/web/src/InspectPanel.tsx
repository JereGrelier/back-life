import type { SimEvent } from "@back-life/shared";
import { kindFilterLabel } from "./filterEvents";
import type { InspectData } from "./inspect";

interface InspectPanelProps {
  data: InspectData;
  onClose: () => void;
  onSelectEvent: (event: SimEvent) => void;
  onSelectState?: (stateId: number) => void;
  onSelectBurg?: (burgId: number) => void;
}

export function InspectPanel({
  data,
  onClose,
  onSelectEvent,
  onSelectState,
  onSelectBurg,
}: InspectPanelProps) {
  return (
    <div
      className="burg-inspect"
      role="dialog"
      aria-label={data.kind === "burg" ? `Fiche ${data.burg.name}` : `Fiche ${data.state.name}`}
    >
      {data.kind === "burg" ? (
        <BurgBody data={data} onClose={onClose} onSelectState={onSelectState} />
      ) : (
        <StateBody data={data} onClose={onClose} onSelectBurg={onSelectBurg} />
      )}

      <div className="burg-inspect-events">
        <h3>Événements liés</h3>
        {data.events.length === 0 ? (
          <p className="empty">Rien pour l’instant.</p>
        ) : (
          <ul>
            {data.events.map((event) => (
              <li key={event.id}>
                <button type="button" className="journal-item" onClick={() => onSelectEvent(event)}>
                  <div className="year">
                    An {event.year} · {kindFilterLabel(event.kind)}
                  </div>
                  <div className="title">{event.title}</div>
                  {event.body ? <div className="body">{event.body}</div> : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function BurgBody({
  data,
  onClose,
  onSelectState,
}: {
  data: Extract<InspectData, { kind: "burg" }>;
  onClose: () => void;
  onSelectState?: (stateId: number) => void;
}) {
  const { burg, state, cultureName, populationDisplay, wealthDisplay } = data;
  return (
    <>
      <div className="burg-inspect-header">
        <div>
          <h2>{burg.name}</h2>
          <p className="burg-inspect-sub">{burg.capital ? "Capitale" : "Burg"}</p>
        </div>
        <button type="button" className="burg-inspect-close" onClick={onClose} aria-label="Fermer">
          ×
        </button>
      </div>
      <dl className="burg-inspect-stats">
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
        {cultureName ? (
          <div>
            <dt>Culture</dt>
            <dd>{cultureName}</dd>
          </div>
        ) : null}
      </dl>
    </>
  );
}

function StateBody({
  data,
  onClose,
  onSelectBurg,
}: {
  data: Extract<InspectData, { kind: "state" }>;
  onClose: () => void;
  onSelectBurg?: (burgId: number) => void;
}) {
  const {
    state,
    capitalName,
    burgCount,
    urbanPopulationDisplay,
    ruralPopulationDisplay,
    wealthDisplay,
    expansionismDisplay,
  } = data;
  return (
    <>
      <div className="burg-inspect-header">
        <div>
          <h2>
            <span className="swatch" style={{ background: state.color }} />
            {state.name}
          </h2>
          <p className="burg-inspect-sub">
            Pays · {burgCount} burg{burgCount === 1 ? "" : "s"}
            {capitalName ? ` · cap. ${capitalName}` : ""}
          </p>
        </div>
        <button type="button" className="burg-inspect-close" onClick={onClose} aria-label="Fermer">
          ×
        </button>
      </div>
      <dl className="burg-inspect-stats">
        <div>
          <dt>Pop. urbaine</dt>
          <dd>{urbanPopulationDisplay}</dd>
        </div>
        <div>
          <dt>Pop. rurale</dt>
          <dd>{ruralPopulationDisplay}</dd>
        </div>
        <div>
          <dt>Richesse</dt>
          <dd>{wealthDisplay}</dd>
        </div>
        <div>
          <dt>Expansionnisme</dt>
          <dd>{expansionismDisplay}</dd>
        </div>
        {state.capitalBurgId > 0 && onSelectBurg ? (
          <div>
            <dt>Capitale</dt>
            <dd>
              <button
                type="button"
                className="inspect-link"
                onClick={() => onSelectBurg(state.capitalBurgId)}
              >
                {capitalName ?? `#${state.capitalBurgId}`}
              </button>
            </dd>
          </div>
        ) : null}
      </dl>
    </>
  );
}
