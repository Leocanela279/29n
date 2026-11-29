"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { ResultsPayload, Snapshot } from "@/lib/types";
import { fmtInt, fmtPct, fmtTime } from "@/lib/format";
import Hemicycle from "./Hemicycle";
import PartyBars from "./PartyBars";
import SpainMap from "./SpainMap";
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
const getMode = (): Mode => (new URLSearchParams(location.search).get("demo") === "1" ? "demo" : "live");

function readLocalHistory(): Snapshot[] {
  try {
    return typeof window === "undefined" ? [] : JSON.parse(localStorage.getItem(LS_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function mergeHistory(a: Snapshot[], b: Snapshot[]) {
  const map = new Map<number, Snapshot>();
  for (const s of [...a, ...b]) if (s.escrutado > 0) map.set(s.envio, s);
  return [...map.values()].sort((x, y) => x.envio - y.envio);
}

export default function Dashboard() {
  const mode = useSyncExternalStore(subscribeUrl, getMode, () => "live" as Mode);
  const [data, setData] = useState<ResultsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [metric, setMetric] = useState<"seats" | "pct">("seats");
  const [localHistory, setLocalHistory] = useState<Snapshot[]>(readLocalHistory);

  const load = useCallback(async (m: Mode, signal?: AbortSignal) => {
    try {
      const res = await fetch(`/api/results${m === "demo" ? "?demo=1" : ""}`, { signal });
      const json = await res.json();
      if (!res.ok || json.error) throw new Error(json.error ?? `HTTP ${res.status}`);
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

  const changeMode = (m: Mode) => {
    if (m === mode) return;
    setData(null);
    setSelected(null);
    const url = new URL(location.href);
    if (m === "demo") url.searchParams.set("demo", "1");
    else url.searchParams.delete("demo");
    history.replaceState(null, "", url);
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

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-16 sm:px-6">
      {/* Header */}
      <header className="sticky top-0 z-20 -mx-4 mb-6 border-b border-line bg-[color-mix(in_oklab,var(--bg)_82%,transparent)] px-4 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="flex h-14 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-fg text-[11px] font-bold tracking-tight text-bg">29N</div>
            <div className="min-w-0">
              <h1 className="truncate text-[15px] font-semibold tracking-tight">
                <span className="sm:hidden">Generales 2026</span>
                <span className="hidden sm:inline">Elecciones Generales 2026</span>
              </h1>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full px-2 py-0.5 text-[12px] font-medium text-muted shadow-[0_0_0_1px_var(--line)] sm:inline-flex">
              {isLive ? <span className="live-dot" /> : <span className="size-2 rounded-full bg-amber-500" />}
              {isLive ? "En directo" : "Demo · 23J 2023"}
            </span>
          </div>
          <Segmented
            label="Fuente de datos"
            value={mode}
            onChange={changeMode}
            options={[
              { value: "live", label: "Directo" },
              { value: "demo", label: "Demo" },
            ]}
          />
        </div>
      </header>

      {error && (
        <div className="card enter mb-4 flex items-center justify-between gap-3 px-4 py-3 text-sm">
          <span className="text-muted">
            No se pudo actualizar: <span className="text-fg">{error}</span>
          </span>
          <button type="button" className="btn btn-primary h-8 text-[13px]" onClick={() => load(mode)}>
            Reintentar
          </button>
        </div>
      )}

      {/* KPIs */}
      <section className="card enter mb-4 grid grid-cols-2 gap-x-6 gap-y-5 p-4 sm:p-5 md:grid-cols-4">
        <Stat label="Escrutado" value={n ? <Num value={n.escrutado}>{fmtPct(n.escrutado)}</Num> : <Sk w={96} />}>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-track">
            <div className="bar-fill h-full w-full rounded-full bg-fg" style={{ transform: `scaleX(${(n?.escrutado ?? 0) / 100})` }} />
          </div>
        </Stat>
        <Stat
          label="Participación"
          value={
            n ? (
              <Num value={n.participacion || turnout?.participacion || 0}>
                {fmtPct(n.participacion || turnout?.participacion || 0)}
              </Num>
            ) : (
              <Sk w={96} />
            )
          }
          sub={
            n && !n.participacion && turnout
              ? `Avance de las ${turnout.hora}${turnout.participacionAnt ? ` · 23J: ${fmtPct(turnout.participacionAnt)}` : ""}`
              : n?.participacionAnt
                ? `23J: ${fmtPct(n.participacionAnt)}`
                : undefined
          }
        />
        <Stat label="Votos escrutados" value={n ? <Num value={n.votosTotales}>{fmtInt(n.votosTotales)}</Num> : <Sk w={120} />} sub={n ? `Blancos ${fmtInt(n.votosBlancos)} · Nulos ${fmtInt(n.votosNulos)}` : undefined} />
        <Stat
          label="Última actualización"
          value={data ? <Num value={data.fetchedAt}>{data.mode === "demo" ? "23J" : fmtTime(data.updatedAt && data.envio ? data.updatedAt : data.fetchedAt)}</Num> : <Sk w={96} />}
          sub={data ? (data.mode === "demo" ? "Resultados de julio de 2023" : data.envio ? `Envío nº ${data.envio}` : "Esperando el primer envío") : undefined}
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Hemiciclo */}
        <Card title="Congreso de los Diputados" className="lg:col-span-7" i={1}>
          {n ? <Hemicycle parties={n.parties} total={n.escanosTotales || 350} /> : <Sk h={280} />}
          {n && (
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5">
              {n.parties
                .filter((p) => p.escanos > 0)
                .map((p) => (
                  <span key={p.code} className="inline-flex items-center gap-1.5 text-[12px] text-muted">
                    <span className="size-2 rounded-full" style={{ background: p.color }} />
                    {p.siglas} <span className="font-medium tabular-nums text-fg">{p.escanos}</span>
                  </span>
                ))}
            </div>
          )}
        </Card>

        {/* Resultados del ámbito seleccionado */}
        <Card
          className="order-3 lg:order-none lg:col-span-5 lg:row-span-2 lg:sticky lg:top-20 lg:self-start"
          i={2}
          title={
            <span className="flex items-center gap-1.5">
              <button type="button" onClick={() => setSelected(null)} className={selected ? "text-muted transition-colors hover:text-fg" : "text-fg"}>
                España
              </button>
              {selected && scope && (
                <>
                  <span className="text-subtle">/</span>
                  <span className="text-fg">{scope.name}</span>
                </>
              )}
            </span>
          }
          aside={
            scope && selected ? (
              <span className="text-[12px] tabular-nums text-muted">
                {scope.escanosTotales} esc. · {fmtPct(scope.escrutado)} escrutado
              </span>
            ) : null
          }
        >
          {scope ? <PartyBars key={scope.code} parties={scope.parties} showDelta={data?.mode === "live"} /> : <Sk h={420} />}
        </Card>

        {/* Mapa */}
        <Card
          title="Ganador por provincia"
          className="order-2 lg:order-none lg:col-span-7"
          i={3}
          aside={selected ? <button type="button" className="btn btn-secondary h-7 px-2.5 text-[12px]" onClick={() => setSelected(null)}>Ver España</button> : <span className="text-[12px] text-subtle">Toca una provincia</span>}
        >
          {data ? <SpainMap provinces={data.provinces} selected={selected} onSelect={setSelected} /> : <Sk h={360} />}
        </Card>

        {/* Evolución */}
        <Card
          title="Evolución del escrutinio"
          className="order-4 lg:order-none lg:col-span-12"
          i={4}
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
          {data ? <EvolutionChart history={history_} colors={data.colors} metric={metric} /> : <Sk h={288} />}
          {data?.mode === "demo" && <p className="mt-2 text-[12px] text-subtle">En modo demo la evolución es simulada a partir del resultado final.</p>}
        </Card>
      </div>

      <footer className="mt-10 flex flex-col gap-1 text-[12px] text-subtle sm:flex-row sm:justify-between">
        <span>Fuente: {data?.source ?? "Ministerio del Interior"}. Datos provisionales, sin validez jurídica.</span>
        <span>Se actualiza cada {POLL_MS / 1000} s</span>
      </footer>
    </div>
  );
}

function Sk({ w, h = 28 }: { w?: number; h?: number }) {
  return <span className="skeleton block" style={{ width: w ?? "100%", height: h }} />;
}
