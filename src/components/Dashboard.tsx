"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { ResultsPayload, Snapshot } from "@/lib/types";
import { fmtInt, fmtPct, fmtTime } from "@/lib/format";
import Hemicycle from "./Hemicycle";
import Polls from "./Polls";
import SeatsSummary from "./SeatsSummary";
import BottomNav from "./BottomNav";
import PartyBars from "./PartyBars";
import SpainMap, { type MapMode } from "./SpainMap";
import TurnoutChart from "./TurnoutChart";
import { currentTurnout } from "@/lib/turnout";
import EvolutionChart from "./EvolutionChart";
import { Card, Num, Segmented, Stat } from "./ui";

const POLL_MS = 20_000;
const LS_KEY = "29n:history";

type Mode = "live" | "demo";

// El modo vive en la URL (?demo=1) para poder compartir enlaces.
const URL_EVENT = "29n:url";
const subscribeUrl = (cb: () => void) => {
  window.addEventListener(URL_EVENT, cb);
  window.addEventListener("popstate", cb);
  return () => {
    window.removeEventListener(URL_EVENT, cb);
    window.removeEventListener("popstate", cb);
  };
};
// La demo solo existe en desarrollo; en producción la web muestra siempre el directo oficial.
const DEV = process.env.NODE_ENV !== "production";
const getMode = (): Mode => (DEV && new URLSearchParams(location.search).get("demo") === "1" ? "demo" : "live");

const isSnapshot = (x: unknown): x is Snapshot =>
  !!x &&
  typeof x === "object" &&
  typeof (x as Snapshot).envio === "number" &&
  typeof (x as Snapshot).escrutado === "number" &&
  !!(x as Snapshot).seats &&
  typeof (x as Snapshot).seats === "object" &&
  !!(x as Snapshot).pct &&
  typeof (x as Snapshot).pct === "object";

/** Histórico guardado en este navegador (solo instantáneas oficiales ya recibidas). Si está corrupto, se descarta. */
function readLocalHistory(): Snapshot[] {
  try {
    if (typeof window === "undefined") return [];
    const raw: unknown = JSON.parse(localStorage.getItem(LS_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter(isSnapshot) : [];
  } catch {
    return [];
  }
}

function mergeHistory(a: Snapshot[], b: Snapshot[]) {
  const map = new Map<number, Snapshot>();
  for (const s of [...a, ...b]) if (isSnapshot(s) && s.escrutado > 0) map.set(s.envio, s);
  return [...map.values()].sort((x, y) => x.envio - y.envio);
}

export default function Dashboard() {
  const mode = useSyncExternalStore(subscribeUrl, getMode, () => "live" as Mode);
  const [data, setData] = useState<ResultsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [metric, setMetric] = useState<"seats" | "pct">("seats");
  const [pact, setPact] = useState<Set<string>>(() => new Set());
  const togglePact = (code: string) =>
    setPact((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  const [localHistory, setLocalHistory] = useState<Snapshot[]>(readLocalHistory);

  const load = useCallback(async (m: Mode, signal?: AbortSignal) => {
    try {
      const qs = new URLSearchParams();
      if (m === "demo") qs.set("demo", "1");
      const fx = new URLSearchParams(location.search).get("fixture"); // escenarios de prueba (solo dev)
      if (fx) qs.set("fixture", fx);
      const res = await fetch(`/api/results${qs.size ? `?${qs}` : ""}`, { signal });
      const json = await res.json();
      if (!res.ok || !json.national) throw new Error(json.error ?? `HTTP ${res.status}`);
      setData(json);
      setError(null);
      if (m === "live" && json.envio > 0 && json.national.escrutado > 0) {
        const n = json.national;
        const snap: Snapshot = {
          envio: json.envio,
          fecha: json.updatedAt ?? json.fetchedAt,
          escrutado: n.escrutado,
          seats: Object.fromEntries(n.parties.filter((p: { escanos: number }) => p.escanos > 0).map((p: { siglas: string; escanos: number }) => [p.siglas, p.escanos])),
          pct: Object.fromEntries(n.parties.filter((p: { pct: number }) => p.pct >= 1).map((p: { siglas: string; pct: number }) => [p.siglas, p.pct])),
        };
        setLocalHistory((h) => {
          const next = mergeHistory(h, [snap]);
          try {
            localStorage.setItem(LS_KEY, JSON.stringify(next));
          } catch {}
          return next;
        });
      }
    } catch (e) {
      if (signal?.aborted) return;
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  // Polling; se pausa cuando la pestaña no está visible y refresca al volver.
  useEffect(() => {
    // setState ocurre tras el await de la petición, no de forma síncrona.
    // Al cambiar de modo se cancelan las peticiones del modo anterior para que no pisen los datos.
    const ctrl = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load(mode, ctrl.signal);
    let t: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      clearInterval(t);
      t = setInterval(() => load(mode, ctrl.signal), POLL_MS);
    };
    const onVis = () => {
      if (document.hidden) clearInterval(t);
      else {
        load(mode, ctrl.signal);
        start();
      }
    };
    start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      ctrl.abort();
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [mode, load]);

  // La demo (?demo=1) queda solo como herramienta de prueba, sin selector visible.
  const exitDemo = () => {
    setData(null);
    setSelected(null);
    setPact(new Set());
    history.replaceState(null, "", location.pathname);
    window.dispatchEvent(new Event(URL_EVENT));
  };

  const history_ = useMemo(() => {
    if (!data) return [];
    return data.mode === "demo" ? data.history : mergeHistory(data.history, localHistory);
  }, [data, localHistory]);

  const scope = useMemo(() => {
    if (!data) return null;
    return (selected && data.provinces.find((p) => p.code === selected)) || data.national;
  }, [data, selected]);

  const n = data?.national;
  const turnout = data?.avances.at(-1);
  const isLive = mode === "live";
  const waiting = isLive && data && n && n.escrutado === 0;
  const selectedScope = selected ? data?.provinces.find((p) => p.code === selected) : undefined;
  // Sin escrutinio, el mapa arranca en participación para no verse vacío
  const [mapModeChoice, setMapModeChoice] = useState<MapMode | null>(null);
  const mapMode: MapMode = mapModeChoice ?? (n && n.escrutado > 0 ? "winner" : "turnout");
  const turnoutScope = selectedScope ?? n;

  const scrollTo = (id: string) => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  return (
    <div className="min-h-dvh">
      {/* Header: respeta el notch con safe-area */}
      <header className="sticky top-0 z-30 border-b border-line bg-[color-mix(in_oklab,var(--bg)_80%,transparent)] pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-3 px-[max(1rem,env(safe-area-inset-left))] sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-fg text-[11px] font-bold tracking-tight text-bg">29N</div>
            <div className="min-w-0 leading-tight">
              <h1 className="truncate text-[15px] font-semibold tracking-tight">
                <span className="sm:hidden">Generales 2026</span>
                <span className="hidden sm:inline">Elecciones Generales 2026</span>
              </h1>
              <div className="flex items-center gap-1.5 text-[12px] text-muted">
                {/* Verde solo cuando hay conexión con el Ministerio; ámbar mientras conecta o reconecta */}
                {isLive && data && !error ? <span className="live-dot" /> : <span className="size-2 animate-pulse rounded-full bg-amber-500" />}
                {!isLive ? "Demo · datos del 23J (solo desarrollo)" : error ? "Reconectando…" : <LiveAgo since={data?.fetchedAt} />}
              </div>
            </div>
          </div>
          {!isLive && (
            <button type="button" className="btn btn-secondary h-9 shrink-0 text-[13px]" onClick={exitDemo}>
              Salir de la demo
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1200px] px-[max(1rem,env(safe-area-inset-left))] pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-6 lg:pb-16">
        {/* Si el Ministerio no responde: mensaje de espera, nunca datos de reserva */}
        {error && !data && (
          <div role="status" className="card enter mb-3 flex gap-3 p-4">
            <span className="mt-1.5 size-2 shrink-0 animate-pulse rounded-full bg-amber-500" />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-medium">Conectando con el Ministerio del Interior…</p>
              <p className="mt-0.5 text-[13px] text-muted">
                Los datos oficiales aparecerán aquí en cuanto estén disponibles. Reintentamos automáticamente.
              </p>
            </div>
            <button type="button" className="btn btn-primary h-9 shrink-0 self-center text-[13px]" onClick={() => load(mode)}>
              Reintentar
            </button>
          </div>
        )}
        {error && data && (
          <div role="status" className="card enter mb-3 flex items-center gap-3 px-4 py-3">
            <span className="size-2 shrink-0 animate-pulse rounded-full bg-amber-500" />
            <p className="min-w-0 flex-1 text-[13px] text-muted">
              Reconectando con el Ministerio… Lo que ves son los últimos datos oficiales recibidos
              {data.updatedAt && data.envio ? ` (envío nº ${data.envio}, ${fmtTime(data.updatedAt)})` : ""}.
            </p>
          </div>
        )}

        {waiting && (
          <div className="card enter mb-3 flex gap-3 p-4">
            <span className="live-dot mt-1.5 shrink-0" />
            <div>
              <p className="text-[14px] font-medium">Esperando el primer avance del escrutinio</p>
              <p className="mt-0.5 text-[13px] text-muted">
                El Ministerio publica el escrutinio tras el cierre de los colegios. No hace falta recargar: la página se actualiza sola en cuanto llegue el primer dato oficial.
              </p>
            </div>
          </div>
        )}

        {/* KPIs */}
        <section id="resumen" className="card enter mb-3 grid scroll-mt-20 grid-cols-2 gap-x-4 gap-y-5 p-4 sm:mb-4 sm:p-5 md:grid-cols-4">
          <Stat label="Escrutado" value={n ? <Num value={n.escrutado}>{fmtPct(n.escrutado)}</Num> : <Sk w={96} />}>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-track">
              <div className="bar-fill h-full w-full rounded-full bg-fg" style={{ transform: `scaleX(${(n?.escrutado ?? 0) / 100})` }} />
            </div>
          </Stat>
          <Stat
            label="Participación"
            value={
              n ? (
                <Num value={n.participacion || turnout?.participacion || 0}>{fmtPct(n.participacion || turnout?.participacion || 0)}</Num>
              ) : (
                <Sk w={96} />
              )
            }
            sub={
              n && !n.participacion && turnout
                ? `Avance ${turnout.hora}${turnout.participacionAnt ? ` · 23J ${fmtPct(turnout.participacionAnt)}` : ""}`
                : n?.participacionAnt
                  ? `23J ${fmtPct(n.participacionAnt)}`
                  : undefined
            }
          />
          <Stat
            label="Votos escrutados"
            value={n ? <Num value={n.votosTotales}>{fmtInt(n.votosTotales)}</Num> : <Sk w={110} />}
            sub={n ? `Blancos ${fmtInt(n.votosBlancos)} · Nulos ${fmtInt(n.votosNulos)}` : undefined}
          />
          <Stat
            label="Último envío"
            value={
              data ? (
                <Num value={`${data.envio}-${data.mode}`}>{data.mode === "demo" ? "23J" : data.envio && data.updatedAt ? fmtTime(data.updatedAt) : "—"}</Num>
              ) : (
                <Sk w={96} />
              )
            }
            sub={data ? (data.mode === "demo" ? "Resultados de julio de 2023" : data.envio ? `Envío nº ${data.envio}` : n && n.escrutado > 0 ? "Escrutinio en curso" : "Aún sin escrutinio") : undefined}
          />
        </section>

        <div className="grid gap-3 sm:gap-4 lg:grid-cols-12">
          {/* Hemiciclo */}
          <Card title="Congreso de los Diputados" className="lg:col-span-7" i={1}>
            {n ? <Hemicycle parties={n.parties} total={n.escanosTotales || 350} highlight={pact} /> : <Sk h={200} />}
            {n && (
              <SeatsSummary
                parties={n.parties}
                escrutado={n.escrutado}
                total={n.escanosTotales || 350}
                selected={pact}
                onToggle={togglePact}
                onClear={() => setPact(new Set())}
              />
            )}
          </Card>

          {/* Resultados del ámbito seleccionado */}
          <Card
            className="scroll-mt-20 lg:col-span-5"
            i={2}
            id="partidos"
            title={
              <span className="flex items-center gap-1.5">
                <button type="button" onClick={() => setSelected(null)} className={`-my-2 py-2 ${selected ? "text-muted transition-colors hover:text-fg" : "text-fg"}`}>
                  España
                </button>
                {selected && scope && (
                  <>
                    <span className="text-subtle">/</span>
                    <span className="truncate text-fg">{scope.name}</span>
                  </>
                )}
              </span>
            }
            aside={
              scope && selected ? (
                <span className="shrink-0 text-[12px] tabular-nums text-muted">
                  {scope.escanosTotales} esc. · {fmtPct(scope.escrutado)}
                </span>
              ) : null
            }
          >
            {scope ? <PartyBars key={scope.code} parties={scope.parties} showDelta={data?.mode === "live"} /> : <Sk h={360} />}
          </Card>

          {/* Mapa */}
          <Card
            id="mapa"
            title={
              <>
                <span className="sm:hidden">Mapa</span>
                <span className="hidden sm:inline">{mapMode === "turnout" ? "Participación por provincia" : "Ganador por provincia"}</span>
              </>
            }
            className="scroll-mt-20 lg:col-span-7"
            i={3}
            aside={
              <Segmented
                label="Qué muestra el mapa"
                value={mapMode}
                onChange={setMapModeChoice}
                options={[
                  { value: "winner", label: "Ganador" },
                  { value: "turnout", label: "Participación" },
                ]}
              />
            }
          >
            {data ? <SpainMap provinces={data.provinces} selected={selected} onSelect={setSelected} mode={mapMode} /> : <Sk h={280} />}
            {/* Selector nativo: alternativa al mapa (Ceuta y Melilla son diminutas, y sirve con teclado) */}
            {data && (
              <div className="mt-3 flex items-center gap-2">
                <label className="relative min-w-0 flex-1">
                  <span className="sr-only">Elegir provincia</span>
                  <select
                    value={selected ?? ""}
                    onChange={(e) => setSelected(e.target.value || null)}
                    className="h-10 w-full appearance-none rounded-[10px] bg-card pr-9 pl-3 text-[16px] shadow-[0_0_0_1px_var(--line-strong)] outline-none focus-visible:shadow-[0_0_0_2px_var(--fg)] sm:text-[14px]"
                  >
                    <option value="">Toda España</option>
                    {[...data.provinces]
                      .sort((a, b) => a.name.localeCompare(b.name, "es"))
                      .map((p) => (
                        <option key={p.code} value={p.code}>
                          {p.name}
                        </option>
                      ))}
                  </select>
                  <svg className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </label>
                {selected && (
                  <button type="button" className="btn btn-secondary h-10 shrink-0 px-3 text-[13px]" onClick={() => setSelected(null)}>
                    Ver España
                  </button>
                )}
              </div>
            )}

            {/* Móvil: resumen de la provincia tocada justo debajo del mapa */}
            {selectedScope && (
              <div key={selectedScope.code} className="enter mt-3 rounded-xl bg-track p-3 lg:hidden">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[15px] font-semibold">{selectedScope.name}</span>
                  <span className="text-[12px] tabular-nums text-muted">
                    {selectedScope.escanosTotales} esc. · {fmtPct(selectedScope.escrutado)} escrutado
                  </span>
                </div>
                {mapMode === "turnout" ? (
                  <TurnoutLine scope={selectedScope} />
                ) : selectedScope.parties.some((p) => p.votos > 0) ? (
                  <ul className="mt-2 grid grid-cols-2 gap-1.5">
                    {selectedScope.parties
                      .filter((p) => p.votos > 0)
                      .slice(0, 6)
                      .map((p) => (
                        <li key={p.code} className="flex items-center justify-between gap-2 rounded-lg bg-card px-2.5 py-2 shadow-[0_0_0_1px_var(--line)]">
                          <span className="flex min-w-0 items-center gap-1.5 text-[13px]">
                            <span className="size-2 shrink-0 rounded-full" style={{ background: p.color }} />
                            <span className="truncate">{p.siglas}</span>
                          </span>
                          <span className="text-[13px] font-semibold tabular-nums">{p.escanos}</span>
                        </li>
                      ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-[13px] text-muted">Aún no hay votos escrutados.</p>
                )}
                <button
                  type="button"
                  className="btn btn-secondary mt-2.5 h-10 w-full text-[13px]"
                  onClick={() => scrollTo(mapMode === "turnout" ? "participacion" : "partidos")}
                >
                  {mapMode === "turnout" ? "Ver evolución de la participación" : "Ver todos los resultados"}
                </button>
              </div>
            )}
          </Card>

          {/* Participación */}
          <Card
            id="participacion"
            title={
              <span>
                Participación{turnoutScope && selectedScope ? <span className="text-fg"> · {selectedScope.name}</span> : null}
              </span>
            }
            className="scroll-mt-20 lg:col-span-5"
            i={4}
          >
            {turnoutScope ? <TurnoutChart key={turnoutScope.code} scope={turnoutScope} /> : <Sk h={240} />}
          </Card>

          {/* Evolución */}
          <Card
            id="evolucion"
            title="Evolución del escrutinio"
            className="scroll-mt-20 lg:col-span-12"
            i={5}
            aside={
              <Segmented
                label="Métrica"
                value={metric}
                onChange={setMetric}
                options={[
                  { value: "seats", label: "Escaños" },
                  { value: "pct", label: "% votos" },
                ]}
              />
            }
          >
            {data ? <EvolutionChart history={history_} colors={data.colors} metric={metric} /> : <Sk h={240} />}
          </Card>

          {/* Sondeos */}
          <Card id="sondeos" title="Sondeos y encuestas" className="scroll-mt-20 lg:col-span-12" i={6}>
            <Polls colors={data?.colors ?? {}} official={data?.mode === "live" ? n : undefined} />
          </Card>
        </div>

        <footer className="mt-8 flex flex-col gap-1 text-[12px] text-subtle sm:flex-row sm:justify-between">
          <span>Fuente: Ministerio del Interior, resultados provisionales. Sin validez jurídica.</span>
          <span>Se actualiza cada {POLL_MS / 1000} s</span>
        </footer>
      </main>

      <BottomNav
        items={[
          { id: "resumen", label: "Resumen" },
          { id: "mapa", label: "Mapa" },
          { id: "participacion", label: "Participación" },
          { id: "evolucion", label: "Evolución" },
          { id: "sondeos", label: "Sondeos" },
        ]}
        onGo={scrollTo}
      />
    </div>
  );
}

/** "Actualizado hace 12 s": deja claro que la página sigue viva. */
function LiveAgo({ since }: { since?: string }) {
  // La hora se lee solo en el cliente (en un intervalo), nunca durante el render/prerender.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!since) return <>Conectando…</>;
  if (now === null) return <>En directo</>;
  const s = Math.max(0, Math.round((now - Date.parse(since)) / 1000));
  return <span className="tabular-nums">En directo · hace {s < 60 ? `${s} s` : `${Math.floor(s / 60)} min`}</span>;
}

function TurnoutLine({ scope }: { scope: import("@/lib/types").ScopeResult }) {
  const t = currentTurnout(scope);
  if (!t) return <p className="mt-1 text-[13px] text-muted">Sin datos de participación.</p>;
  const d = t.ant !== undefined ? t.value - t.ant : null;
  return (
    <div className="mt-2 flex items-baseline gap-2">
      <span className="text-[22px] font-semibold tabular-nums">{fmtPct(t.value)}</span>
      <span className="text-[12px] text-muted">
        {t.label === "Escrutinio" ? "escrutinio" : `a las ${t.label}`}
        {t.ant !== undefined && ` · 23J ${fmtPct(t.ant)}`}
        {d !== null && ` · ${d >= 0 ? "+" : ""}${d.toLocaleString("es-ES", { maximumFractionDigits: 1 })} pts`}
      </span>
    </div>
  );
}

function Sk({ w, h = 28 }: { w?: number; h?: number }) {
  return <span className="skeleton block" style={{ width: w ?? "100%", height: h }} />;
}
