/**
 * Adaptador de la web oficial de resultados del Ministerio del Interior
 * (resultados.29neleccionesgenerales.es). Usa el mismo backend JSON que su frontend.
 *
 *   /backend-difu/nomenclator/getPartidosColorAgrup          -> catálogo de partidos (siglas, color)
 *   /backend-difu/scope/data/getScopeData/{scope}/1/2/1/1/30 -> escrutinio España + mapa de 52 provincias
 *   /backend-difu/scope/data/getScopeData/{scope}/1/2/0/1/30 -> avances de participación España + 52 provincias
 *
 * electionCode 2 = Congreso. electoralMoment 0 = día (participación), 1 = noche (escrutinio).
 */
import type { PartyResult, ResultsPayload, ScopeResult, Snapshot, TurnoutAdvance } from "./types";

const BASE = process.env.INTERIOR_BASE_URL ?? "https://resultados.29neleccionesgenerales.es";
const SPAIN_SCOPE = "00000000000000000000000b";
const CONGRESO = 2;
const CONVOCATORIA = "11-26";
const CONVOCATORIA_ANT = "07-23";

// El WAF del Ministerio rechaza user-agents que no parecen un navegador.
const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "es-ES,es;q=0.9",
  Referer: `${BASE}/`,
};

type ProDef = { pro?: number; def?: number } | null | undefined;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = any;

const pro = (v: ProDef): number => (v && typeof v === "object" ? (v.pro ?? 0) : 0);

async function getJson(path: string): Promise<Raw> {
  const res = await fetch(`${BASE}${path}`, {
    headers: HEADERS,
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`${path} -> HTTP ${res.status}`);
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("json")) throw new Error(`${path} -> respuesta no JSON (posible bloqueo WAF)`);
  return res.json();
}

type Catalog = Record<string, Record<string, { siglas: string; nombre: string; color: string; agrupacion: string }>>;
let catalogCache: { at: number; data: Catalog } | null = null;

async function getCatalog(): Promise<Catalog> {
  if (catalogCache && Date.now() - catalogCache.at < 10 * 60_000) return catalogCache.data;
  const raw = await getJson("/backend-difu/nomenclator/getPartidosColorAgrup");
  const elec = (raw.elecciones as Raw[]).find((e) => e.eleccion === CONGRESO);
  const data: Catalog = {};
  for (const [conv, v] of Object.entries<Raw>(elec?.convocatoria ?? {})) data[conv] = v.partidos ?? {};
  catalogCache = { at: Date.now(), data };
  return data;
}

function normalizeParties(rawParties: Raw[] | null | undefined, catalog: Catalog, conv: string): PartyResult[] {
  const cat = catalog[conv] ?? {};

  const out: PartyResult[] = [];
  for (const p of rawParties ?? []) {
    const code = String(p.codigo);
    const info = cat[code];
    if (!info) continue; // "00" = huecos sin candidatura
    // El Ministerio relaciona cada partido con su equivalente de 2023 en partidosEnfrentamiento
    const prev = (p.partidosEnfrentamiento as Raw[] | undefined)?.find((x) => x.convocatoria === CONVOCATORIA_ANT);
    out.push({
      code,
      siglas: info.siglas,
      nombre: info.nombre,
      color: info.color,
      votos: pro(p.votos),
      pct: pro(p.porcentaje),
      escanos: pro(p.cargos),
      pctAnt: prev ? pro(prev.porcentaje) || prev.porcentaje?.def : undefined,
      escanosAnt: prev ? pro(prev.cargos) || prev.cargos?.def : undefined,
    });
  }
  return out.sort((a, b) => b.escanos - a.escanos || b.votos - a.votos);
}

function normalizeScope(code: string, name: string, s: Raw, catalog: Catalog, conv: string, ant?: Raw): ScopeResult {
  return {
    code,
    name,
    escrutado: pro(s?.porcMesasEscrutadas),
    participacion: pro(s?.participacion),
    participacionAnt: ant ? pro(ant.participacion) : undefined,
    votosTotales: pro(s?.votosTotales),
    votosBlancos: pro(s?.votosBlancos),
    votosNulos: pro(s?.votosNulos),
    escanosTotales: typeof s?.cargos === "number" ? s.cargos : 0,
    parties: normalizeParties(s?.partidos, catalog, conv),
  };
}

const titleCase = (s: string) =>
  s.toLowerCase().replace(/(^|[\s/(-])(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase());

export async function fetchInterior(demo: boolean): Promise<Omit<ResultsPayload, "history">> {
  const [catalog, night, day] = await Promise.all([
    getCatalog(),
    getJson(`/backend-difu/scope/data/getScopeData/${SPAIN_SCOPE}/1/${CONGRESO}/1/1/30`),
    getJson(`/backend-difu/scope/data/getScopeData/${SPAIN_SCOPE}/1/${CONGRESO}/0/1/30`).catch(() => null),
  ]);

  const scope = night.scope;
  const mapa: Raw[] = night.mapa ?? scope.mapa ?? [];

  const antOf = (s: Raw) => (s?.escrutinioAnt as Raw[] | undefined)?.find((a) => a.convocatoria === CONVOCATORIA_ANT);
  // Modo demo: pinta los resultados reales de julio de 2023 que el Ministerio incluye como comparativa.
  // `s` es el objeto de ámbito (España o provincia), que trae `escrutinio` y `escrutinioAnt`.
  const pick = (s: Raw) => (demo ? antOf(s) : s?.escrutinio);
  const conv = demo ? CONVOCATORIA_ANT : CONVOCATORIA;

  const nationalRaw = pick(scope);
  const national = normalizeScope("ES", "España", nationalRaw, catalog, conv, demo ? undefined : antOf(scope));
  if (!national.escanosTotales) national.escanosTotales = 350;

  const provinces = mapa.map((m) =>
    normalizeScope(
      String(m.codigo).padStart(2, "0"),
      titleCase(m.nombre),
      pick(m),
      catalog,
      conv,
      demo ? undefined : antOf(m),
    ),
  );

  const toAdvances = (raw: Raw): TurnoutAdvance[] =>
    ((raw?.avances?.avances as Raw[]) ?? []).map((a) => ({
      hora: a.hora,
      participacion: pro(a.participacion),
      participacionAnt: (a.avancesAnt as Raw[] | undefined)?.length ? pro(a.avancesAnt[0].participacion) : undefined,
    }));
  const avances = toAdvances(day?.scope);

  // Participación por provincia (avances de las 14:00 y 18:00) y la del 23J al cierre
  const dayMap = new Map<string, Raw>(((day?.mapa ?? []) as Raw[]).map((m) => [String(m.codigo).padStart(2, "0"), m]));
  for (const p of provinces) {
    p.avances = toAdvances(dayMap.get(p.code));
  }
  national.avances = avances;
  if (national.participacionAnt === undefined) national.participacionAnt = pro(antOf(scope)?.participacion) || undefined;
  mapa.forEach((m, i) => {
    if (provinces[i].participacionAnt === undefined) provinces[i].participacionAnt = pro(antOf(m)?.participacion) || undefined;
  });

  const colors: Record<string, string> = {};
  for (const p of Object.values(catalog[conv] ?? {})) colors[p.siglas] = p.color;

  return {
    mode: demo ? "demo" : "live",
    source: "Ministerio del Interior — resultados provisionales",
    updatedAt: demo ? null : (scope.escrutinio?.fecha?.pro ?? null),
    fetchedAt: new Date().toISOString(),
    envio: demo ? 0 : (scope.escrutinio?.envio ?? 0),
    national,
    provinces,
    avances,
    colors,
  };
}

export function toSnapshot(p: Omit<ResultsPayload, "history">): Snapshot {
  const seats: Record<string, number> = {};
  const pct: Record<string, number> = {};
  for (const party of p.national.parties) {
    if (party.escanos > 0 || party.pct >= 1) {
      seats[party.siglas] = (seats[party.siglas] ?? 0) + party.escanos;
      pct[party.siglas] = (pct[party.siglas] ?? 0) + party.pct;
    }
  }
  return { envio: p.envio, fecha: p.updatedAt ?? p.fetchedAt, escrutado: p.national.escrutado, seats, pct };
}

/** Evolución simulada para el modo demo: converge hacia el resultado final. */
export function demoHistory(final: Snapshot): Snapshot[] {
  const steps = [5, 12, 20, 30, 42, 55, 68, 80, 90, 97, 100];
  let seed = 7;
  const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280) * 2 - 1;
  return steps.map((escrutado, i) => {
    const noise = (100 - escrutado) / 100;
    const seats: Record<string, number> = {};
    const pct: Record<string, number> = {};
    for (const [k, v] of Object.entries(final.seats)) seats[k] = Math.max(0, Math.round(v + rand() * 12 * noise));
    for (const [k, v] of Object.entries(final.pct)) pct[k] = Math.max(0, +(v + rand() * 3 * noise).toFixed(2));
    return { envio: i + 1, fecha: final.fecha, escrutado, seats, pct };
  });
}
