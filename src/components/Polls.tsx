"use client";

import { useEffect, useState } from "react";
import type { Poll, ScopeResult } from "@/lib/types";
import { ideologyRank } from "@/lib/format";
import type { CisStudy } from "@/data/cis";
import CisComparison from "./CisComparison";

type PollsResponse = { embargo: boolean; until: string; polls: Poll[]; cis: CisStudy | null };

const FALLBACK: Record<string, string> = {
  PP: "#0556a1",
  PSOE: "#e11318",
  VOX: "#1EC118",
  FA: "#B8D856",
  PODEMOS: "#8A64E9",
  SALF: "#9D4F2A",
};

const mid = (v: number | [number, number]) => (Array.isArray(v) ? (v[0] + v[1]) / 2 : v);
const label = (v: number | [number, number]) => (Array.isArray(v) ? `${v[0]}–${v[1]}` : `${v}`);

type Row = { key: string; title: string; sub?: string; badge?: string; url?: string; seats: [string, number | [number, number]][] };

function SeatBar({ seats, colors, total = 350 }: { seats: Row["seats"]; colors: Record<string, string>; total?: number }) {
  const ordered = [...seats].sort((a, b) => ideologyRank(a[0]) - ideologyRank(b[0]));
  const widths = ordered.map(([, v]) => (mid(v) / total) * 100);
  const lefts = widths.map((_, i) => widths.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <div className="relative h-3 w-full overflow-hidden rounded-full bg-track">
      {ordered.map(([k, v], i) => {
        const w = widths[i];
        const left = lefts[i];
        return (
          <span
            key={k}
            className="absolute inset-y-0 transition-[left,width] duration-500 ease-out"
            style={{ left: `${left}%`, width: `${w}%`, background: colors[k] ?? FALLBACK[k] ?? "#888" }}
            title={`${k}: ${label(v)}`}
          />
        );
      })}
      {/* Mayoría absoluta: 176 de 350 */}
      <span className="absolute inset-y-[-2px] w-px bg-fg" style={{ left: `${(176 / total) * 100}%` }} aria-hidden />
    </div>
  );
}

export default function Polls({ colors, official }: { colors: Record<string, string>; official?: ScopeResult }) {
  const [res, setRes] = useState<PollsResponse | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/polls")
        .then((r) => r.json())
        .then((j) => alive && setRes(j))
        .catch(() => {});
    load();
    const t = setInterval(load, 30_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  if (!res) return <span className="skeleton block h-40" />;

  if (res.embargo) {
    const hora = new Date(res.until).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
    return (
      <div className="rounded-xl bg-track px-4 py-6 text-center">
        <p className="text-[15px] font-medium">Los sondeos se publican a las {hora}</p>
        <p className="mx-auto mt-1 max-w-sm text-[13px] text-muted">
          La ley electoral (LOREG, art. 69.7) prohíbe difundir encuestas hasta el cierre de los colegios. A esa hora se activará sola, con la estimación del CIS comparada con el escrutinio oficial.
        </p>
      </div>
    );
  }

  const cis = res.cis ? <CisComparison study={res.cis} national={official} /> : null;
  if (!res.polls.length) return cis ?? <p className="py-8 text-center text-sm text-muted">Todavía no hay sondeos registrados.</p>;

  const rows: Row[] = [];
  if (official && official.escrutado > 0) {
    rows.push({
      key: "oficial",
      title: "Escrutinio oficial",
      sub: `${official.escrutado.toLocaleString("es-ES", { maximumFractionDigits: 2 })} % escrutado`,
      badge: "Ministerio",
      seats: official.parties.filter((p) => p.escanos > 0).map((p) => [p.siglas, p.escanos]),
    });
  }
  for (const p of res.polls) {
    rows.push({
      key: p.id,
      title: `${p.empresa} · ${p.medio}`,
      sub: [p.tipo === "pie-de-urna" ? "Sondeo a pie de urna" : "Encuesta preelectoral", p.trabajoCampo].filter(Boolean).join(" · "),
      badge: p.tipo === "pie-de-urna" ? "20:00" : undefined,
      url: p.url,
      seats: Object.entries(p.escanos).sort((a, b) => mid(b[1]) - mid(a[1])),
    });
  }

  return (
    <div className="space-y-8">
    {cis}
    <ul className="space-y-5">
      {rows.map((r) => {
        const known = r.seats.reduce((a, [, v]) => a + mid(v), 0);
        return (
          <li key={r.key}>
            <div className="mb-2 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[14px] font-medium">{r.title}</span>
                  {r.badge && (
                    <span className="shrink-0 rounded-full px-1.5 py-px text-[11px] font-medium text-muted shadow-[0_0_0_1px_var(--line-strong)]">{r.badge}</span>
                  )}
                </div>
                {r.sub && <div className="mt-0.5 text-[12px] text-subtle">{r.sub}</div>}
              </div>
              {r.url && (
                <a href={r.url} target="_blank" rel="noreferrer" className="shrink-0 text-[12px] text-muted underline-offset-2 hover:text-fg hover:underline">
                  Fuente
                </a>
              )}
            </div>
            <SeatBar seats={r.seats} colors={colors} />
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
              {r.seats.map(([k, v]) => (
                <span key={k} className="inline-flex items-center gap-1.5 text-[12px] text-muted">
                  <span className="size-2 rounded-full" style={{ background: colors[k] ?? FALLBACK[k] ?? "#888" }} />
                  {k} <span className="font-medium tabular-nums text-fg">{label(v)}</span>
                </span>
              ))}
              {known < 349 && <span className="text-[12px] text-subtle">· resto sin dato</span>}
            </div>
          </li>
        );
      })}
      <li className="text-[12px] text-subtle">La línea vertical marca la mayoría absoluta (176). Las encuestas no son resultados.</li>
    </ul>
    </div>
  );
}
