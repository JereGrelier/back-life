import type { SimEvent } from "@back-life/shared";
import { kindFilterLabel } from "./filterEvents";
import type { InspectData } from "./inspect";
import { BurgSettlementPreview } from "./settlement/BurgSettlementPreview";

interface InspectPanelProps {
  data: InspectData;
  onClose: () => void;
  onSelectEvent: (event: SimEvent) => void;
  onSelectState?: (stateId: number) => void;
  onSelectBurg?: (burgId: number) => void;
  onSelectPerson?: (personId: number) => void;
  onFollow?: () => void;
  following?: boolean;
}

export function InspectPanel({
  data,
  onClose,
  onSelectEvent,
  onSelectState,
  onSelectBurg,
  onSelectPerson,
  onFollow,
  following = false,
}: InspectPanelProps) {
  const label =
    data.kind === "burg"
      ? `Fiche ${data.burg.name}`
      : data.kind === "state"
        ? `Fiche ${data.state.name}`
        : `Fiche ${data.person.name}`;

  return (
    <div className="burg-inspect" role="region" aria-label={label}>
      {data.kind === "burg" ? (
        <BurgBody
          data={data}
          onClose={onClose}
          onSelectState={onSelectState}
          onSelectPerson={onSelectPerson}
          onFollow={onFollow}
          following={following}
        />
      ) : data.kind === "state" ? (
        <StateBody data={data} onClose={onClose} onSelectBurg={onSelectBurg} />
      ) : (
        <PersonBody
          data={data}
          onClose={onClose}
          onSelectBurg={onSelectBurg}
          onSelectPerson={onSelectPerson}
          onFollow={onFollow}
          following={following}
        />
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
  onSelectPerson,
  onFollow,
  following,
}: {
  data: Extract<InspectData, { kind: "burg" }>;
  onClose: () => void;
  onSelectState?: (stateId: number) => void;
  onSelectPerson?: (personId: number) => void;
  onFollow?: () => void;
  following: boolean;
}) {
  const {
    burg,
    state,
    cultureName,
    populationDisplay,
    wealthDisplay,
    habitabilityDisplay,
    residents,
    coldResidentCount,
    mapSeed,
    populationRate,
  } = data;
  return (
    <>
      <div className="burg-inspect-header">
        <div>
          <h2>{burg.name}</h2>
          <p className="burg-inspect-sub">{burg.capital ? "Capitale" : "Burg"}</p>
        </div>
        <div className="burg-inspect-actions">
          {onFollow ? (
            <button type="button" className={following ? "is-active" : undefined} onClick={onFollow}>
              {following ? "Ne plus suivre" : "Suivre"}
            </button>
          ) : null}
          <button type="button" className="burg-inspect-close" onClick={onClose} aria-label="Fermer">
            ×
          </button>
        </div>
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
        {habitabilityDisplay ? (
          <div>
            <dt>Habitabilité</dt>
            <dd>{habitabilityDisplay}</dd>
          </div>
        ) : null}
      </dl>
      <BurgSettlementPreview
        burg={burg}
        mapSeed={mapSeed}
        populationRate={populationRate}
      />
      <div className="burg-inspect-events">
        <h3>Vies présentes</h3>
        {residents.length === 0 ? (
          <p className="empty">
            Aucune vie active ici
            {coldResidentCount > 0 ? ` (+${coldResidentCount} froides)` : ""}.
          </p>
        ) : (
          <ul className="tie-list">
            {residents.map((resident) => (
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
        {coldResidentCount > 0 && residents.length > 0 ? (
          <p className="meta">+{coldResidentCount} vies froides dans ce burg</p>
        ) : null}
      </div>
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

function PersonBody({
  data,
  onClose,
  onSelectBurg,
  onSelectPerson,
  onFollow,
  following,
}: {
  data: Extract<InspectData, { kind: "person" }>;
  onClose: () => void;
  onSelectBurg?: (burgId: number) => void;
  onSelectPerson?: (personId: number) => void;
  onFollow?: () => void;
  following: boolean;
}) {
  const {
    person,
    burg,
    state,
    agendaLabel,
    jobLabel,
    purseDisplay,
    inventoryDisplay,
    needsDisplay,
    tiesDisplay,
  } = data;
  return (
    <>
      <div className="burg-inspect-header">
        <div>
          <h2>{person.name}</h2>
          <p className="burg-inspect-sub">
            {person.age} ans · {jobLabel} · {agendaLabel}
            {burg ? ` · ${burg.name}` : ""}
          </p>
        </div>
        <div className="burg-inspect-actions">
          {onFollow ? (
            <button type="button" className={following ? "is-active" : undefined} onClick={onFollow}>
              {following ? "Ne plus suivre" : "Suivre"}
            </button>
          ) : null}
          <button type="button" className="burg-inspect-close" onClick={onClose} aria-label="Fermer">
            ×
          </button>
        </div>
      </div>
      <dl className="burg-inspect-stats">
        <div>
          <dt>Bourse</dt>
          <dd>{purseDisplay}</dd>
        </div>
        {needsDisplay.map((n) => (
          <div key={n.key}>
            <dt>{n.key}</dt>
            <dd>{n.value}</dd>
          </div>
        ))}
        <div>
          <dt>Burg</dt>
          <dd>
            {burg && onSelectBurg ? (
              <button type="button" className="inspect-link" onClick={() => onSelectBurg(burg.id)}>
                {burg.name}
              </button>
            ) : (
              (burg?.name ?? "—")
            )}
          </dd>
        </div>
        {state ? (
          <div>
            <dt>Pays</dt>
            <dd>
              <span className="swatch" style={{ background: state.color }} />
              {state.name}
            </dd>
          </div>
        ) : null}
      </dl>
      {inventoryDisplay.length > 0 ? (
        <div className="burg-inspect-events">
          <h3>Inventaire</h3>
          <ul className="tie-list">
            {inventoryDisplay.map((label) => (
              <li key={label}>{label}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {tiesDisplay.length > 0 ? (
        <div className="burg-inspect-events">
          <h3>Relations</h3>
          <ul className="tie-list">
            {tiesDisplay.map((tie) => (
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
    </>
  );
}
