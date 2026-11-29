/**
 * Histórico de snapshots para el gráfico de evolución.
 *
 * Vercel no conserva memoria entre invocaciones, así que si se configuran
 * SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY se guarda cada envío nuevo del Ministerio
 * en la tabla `snapshots` (ver supabase/schema.sql). Sin Supabase, el navegador
 * de cada usuario va acumulando su propio histórico (localStorage).
 */
import type { Snapshot } from "./types";

const URL_ = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ELECTION = "generales-2026-11-29";

export const historyEnabled = Boolean(URL_ && KEY);

const headers = () => ({
  apikey: KEY!,
  Authorization: `Bearer ${KEY}`,
  "Content-Type": "application/json",
});

let lastSavedEnvio = -1;

export async function saveAndLoadHistory(snap: Snapshot): Promise<Snapshot[]> {
  if (!historyEnabled) return [];
  try {
    if (snap.envio > 0 && snap.envio !== lastSavedEnvio && snap.escrutado > 0) {
      await fetch(`${URL_}/rest/v1/snapshots?on_conflict=election,envio`, {
        method: "POST",
        headers: { ...headers(), Prefer: "resolution=ignore-duplicates,return=minimal" },
        body: JSON.stringify({ election: ELECTION, ...snap }),
        signal: AbortSignal.timeout(4000),
      });
      lastSavedEnvio = snap.envio;
    }
    const res = await fetch(
      `${URL_}/rest/v1/snapshots?election=eq.${ELECTION}&select=envio,fecha,escrutado,seats,pct&order=envio.asc`,
      { headers: headers(), cache: "no-store", signal: AbortSignal.timeout(4000) },
    );
    return res.ok ? ((await res.json()) as Snapshot[]) : [];
  } catch {
    return [];
  }
}
