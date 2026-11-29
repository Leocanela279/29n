import type { ScopeResult } from "./types";

/** Participación más reciente de un ámbito: la del escrutinio si ya hay, si no el último avance. */
export function currentTurnout(s: ScopeResult): { value: number; label: string; ant?: number } | null {
  if (s.escrutado > 0 && s.participacion > 0) return { value: s.participacion, label: "Escrutinio", ant: s.participacionAnt };
  const last = s.avances?.at(-1);
  if (!last || !last.participacion) return null;
  return { value: last.participacion, label: last.hora, ant: last.participacionAnt };
}
