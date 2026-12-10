import { generateSettlement, type AzgaarBurgInput } from "settlemaker";

export interface SettlementWorkerRequest {
  readonly id: number;
  readonly input: AzgaarBurgInput;
  readonly seed: number;
  readonly theme?: "blueprint" | "parchment" | "night" | "classic";
}

export type SettlementWorkerResponse =
  | {
      readonly id: number;
      readonly ok: true;
      readonly svg: string;
      readonly geojson: unknown;
      readonly degradedFlags: readonly string[];
    }
  | {
      readonly id: number;
      readonly ok: false;
      readonly error: string;
    };

self.onmessage = (event: MessageEvent<SettlementWorkerRequest>) => {
  const { id, input, seed, theme = "parchment" } = event.data;
  try {
    const result = generateSettlement(input, { seed, theme });
    const degradedFlags = (result.model.degradedFlags ?? []).map(String);
    const response: SettlementWorkerResponse = {
      id,
      ok: true,
      svg: result.svg,
      geojson: result.geojson,
      degradedFlags,
    };
    self.postMessage(response);
  } catch (error) {
    const response: SettlementWorkerResponse = {
      id,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    };
    self.postMessage(response);
  }
};
