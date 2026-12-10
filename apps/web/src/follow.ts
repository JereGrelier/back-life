export type FollowTarget =
  | { readonly kind: "person"; readonly id: number }
  | { readonly kind: "burg"; readonly id: number }
  | null;

export function followLabel(
  follow: FollowTarget,
  names: { personName?: string; burgName?: string },
): string | null {
  if (!follow) return null;
  if (follow.kind === "person") {
    return names.personName ? `Suivi · ${names.personName}` : `Suivi · #${follow.id}`;
  }
  return names.burgName ? `Suivi · ${names.burgName}` : `Suivi burg · #${follow.id}`;
}
