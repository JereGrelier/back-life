import type { AzgaarBurgInput } from "settlemaker";
import type { SettlementWorkerRequest, SettlementWorkerResponse } from "./generate.worker";

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<
  number,
  {
    resolve: (value: Extract<SettlementWorkerResponse, { ok: true }>) => void;
    reject: (reason: Error) => void;
  }
>();

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL("./generate.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = (event: MessageEvent<SettlementWorkerResponse>) => {
      const msg = event.data;
      const slot = pending.get(msg.id);
      if (!slot) return;
      pending.delete(msg.id);
      if (msg.ok) slot.resolve(msg);
      else slot.reject(new Error(msg.error));
    };
    worker.onerror = (event) => {
      const err = new Error(event.message || "Settlement worker failed");
      for (const [, slot] of pending) slot.reject(err);
      pending.clear();
    };
  }
  return worker;
}

/** Run SettleMaker off the main thread. */
export function requestSettlementGeneration(args: {
  readonly input: AzgaarBurgInput;
  readonly seed: number;
  readonly theme?: SettlementWorkerRequest["theme"];
}): Promise<Extract<SettlementWorkerResponse, { ok: true }>> {
  const id = nextId;
  nextId += 1;
  const request: SettlementWorkerRequest = {
    id,
    input: args.input,
    seed: args.seed,
    theme: args.theme ?? "parchment",
  };
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    getWorker().postMessage(request);
  });
}
