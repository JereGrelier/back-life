import type { SimEvent, World } from "@back-life/shared";

export interface MapFocus {
  readonly x: number;
  readonly y: number;
  readonly label: string;
  readonly token: number;
}

export function resolveEventFocus(
  event: SimEvent,
  world: World,
  token: number,
): MapFocus | null {
  const p = event.payload;

  const burgId = asPositiveInt(p.burgId) ?? asPositiveInt(p.fromBurgId);
  if (burgId !== null) {
    const burg = world.burgs.find((b) => b.id === burgId);
    if (burg) {
      return { x: burg.x, y: burg.y, label: event.title, token };
    }
  }

  const cellId = asPositiveInt(p.cellId);
  if (cellId !== null) {
    const cell = world.cells.find((c) => c.id === cellId);
    if (cell) {
      return { x: cell.x, y: cell.y, label: event.title, token };
    }
  }

  const stateIds = [p.stateId, p.attacker, p.defender, p.a, p.b, p.from, p.to]
    .map(asPositiveInt)
    .filter((id): id is number => id !== null);

  for (const stateId of stateIds) {
    const point = stateFocusPoint(world, stateId);
    if (point) {
      return { ...point, label: event.title, token };
    }
  }

  return null;
}

function stateFocusPoint(
  world: World,
  stateId: number,
): { x: number; y: number } | null {
  const state = world.states.find((s) => s.id === stateId);
  if (state) {
    const capital = world.burgs.find((b) => b.id === state.capitalBurgId);
    if (capital) return { x: capital.x, y: capital.y };
  }

  const burgs = world.burgs.filter((b) => b.stateId === stateId);
  if (burgs.length > 0) {
    const x = burgs.reduce((sum, b) => sum + b.x, 0) / burgs.length;
    const y = burgs.reduce((sum, b) => sum + b.y, 0) / burgs.length;
    return { x, y };
  }

  const cells = world.cells.filter((c) => c.stateId === stateId);
  if (cells.length > 0) {
    const x = cells.reduce((sum, c) => sum + c.x, 0) / cells.length;
    const y = cells.reduce((sum, c) => sum + c.y, 0) / cells.length;
    return { x, y };
  }

  return null;
}

function asPositiveInt(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.trunc(n);
}
