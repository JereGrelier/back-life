import { useEffect, useState } from "react";
import type { Burg } from "@back-life/shared";
import { readSettlementCache, writeSettlementCache } from "./cache";
import { requestSettlementGeneration } from "./generateClient";
import { mapBurgToSettlement, SETTLEMENT_THEME } from "./mapInput";

interface BurgSettlementPreviewProps {
  readonly burg: Burg;
  readonly mapSeed: string;
  readonly populationRate: number;
}

type PreviewState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly svg: string; readonly note: string | null }
  | { readonly status: "error"; readonly message: string };

export function BurgSettlementPreview({
  burg,
  mapSeed,
  populationRate,
}: BurgSettlementPreviewProps) {
  const [state, setState] = useState<PreviewState>({ status: "loading" });

  const flagKey = [
    burg.id,
    burg.name,
    Number(burg.capital),
    Number(burg.port),
    Number(burg.walls),
    Number(burg.citadel),
    Number(burg.plaza),
    Number(burg.temple),
    Number(burg.shanty),
    mapSeed,
    populationRate,
  ].join(":");

  useEffect(() => {
    let cancelled = false;
    const mapped = mapBurgToSettlement({ burg, mapSeed, populationRate });

    setState({ status: "loading" });

    void (async () => {
      try {
        const cached = await readSettlementCache(mapped.cacheKey);
        if (cancelled) return;
        if (cached) {
          setState({
            status: "ready",
            svg: cached.svg,
            note: noteFromFlags(cached.degradedFlags),
          });
          return;
        }

        const generated = await requestSettlementGeneration({
          input: mapped.input,
          seed: mapped.seed,
          theme: SETTLEMENT_THEME,
        });
        if (cancelled) return;

        await writeSettlementCache({
          cacheKey: mapped.cacheKey,
          svg: generated.svg,
          geojson: generated.geojson,
          degradedFlags: generated.degradedFlags,
        });
        if (cancelled) return;

        setState({
          status: "ready",
          svg: generated.svg,
          note: noteFromFlags(generated.degradedFlags),
        });
      } catch (error) {
        if (cancelled) return;
        setState({
          status: "error",
          message: error instanceof Error ? error.message : String(error),
        });
      }
    })();

    return () => {
      cancelled = true;
    };
    // flagKey omits population so yearly ticks do not regenerate the plan.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- burg/mapSeed/rate folded into flagKey
  }, [flagKey]);

  return (
    <div className="burg-settlement">
      <h3>Plan de ville</h3>
      {state.status === "loading" ? <p className="meta">Génération du plan…</p> : null}
      {state.status === "error" ? (
        <p className="burg-settlement-error" role="alert">
          Plan indisponible : {state.message}
        </p>
      ) : null}
      {state.status === "ready" ? (
        <>
          {state.note ? <p className="meta">{state.note}</p> : null}
          <div
            className="burg-settlement-preview"
            // SettleMaker SVG is generated locally; not user HTML.
            dangerouslySetInnerHTML={{ __html: state.svg }}
          />
        </>
      ) : null}
    </div>
  );
}

function noteFromFlags(flags: readonly string[]): string | null {
  if (flags.length === 0) return null;
  return `Éléments non placés : ${flags.join(", ")}`;
}
