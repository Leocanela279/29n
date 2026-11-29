"use client";

import type { CisStudy, CisRow } from "@/data/cis";
import type { PartyResult, ScopeResult } from "@/lib/types";
import { fmtInt } from "@/lib/format";

const p1 = (n: number) => `${n.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : "±"}${Math.abs(n).toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;

function Verdict({ row, real }: { row: CisRow; real?: PartyResult }) {
  if (!row.escanos || !real) return null;
  const [lo, hi] = row.escanos;
  const v = real.escanos;
  if (v >= lo && v <= hi)
    return <span className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium text-muted shadow-[0_0_0_1px_var(--line-strong)]">Dentro de la horquilla</span>;
  const off = v < lo ? v - lo : v - hi;
  return (
    <span className="shrink-0 rounded-full bg-amber-500/12 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
      Fuera ({off > 0 ? "+" : "−"}
      {Math.abs(off)})
    </span>
  );
}

/** Pista con la horquilla del CIS sombreada y un punto en los escaños reales. */
function RangeTrack({ range, real, max, color }: { range: [number, number]; real?: number; max: number; color: string }) {
  const pos = (n: number) => `${(Math.min(n, max) / max) * 100}%`;
  return (
    <div className="relative mt-2 h-2 rounded-full bg-track" aria-hidden>
      <span className="absolute inset-y-0 rounded-full opacity-35" style={{ left: pos(range[0]), width: `calc(${pos(range[1])} - ${pos(range[0])} + 4px)`, background: color }} />
      {real !== undefined && (
        <span
          className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full transition-[left] duration-500 ease-out"
          style={{ left: pos(real), background: color, boxShadow: "0 0 0 2px var(--card)" }}
        />
      )}
    </div>
  );
}

export default function CisComparison({ study, national }: { study: CisStudy; national?: ScopeResult }) {
  const byCode = new Map((national?.parties ?? []).map((p) => [p.code, p]));
  const counting = !!national && national.escrutado > 0;
  const max = Math.max(...study.filas.flatMap((r) => [r.escanos?.[1] ?? 0, (r.codigo && byCode.get(r.codigo)?.escanos) || 0])) * 1.08;

  return (
    <section aria-labelledby="cis-title">
      <div className="mb-3">
        <h3 id="cis-title" className="text-[15px] font-semibold tracking-tight">
          Estimación del CIS frente al escrutinio oficial
        </h3>
        <p className="mt-0.5 text-[12px] text-muted">
          Estudio {study.estudio} · {study.titulo} · {study.fecha} · {fmtInt(study.entrevistas)} entrevistas ·{" "}
          <a href={study.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-fg">
            PDF oficial
          </a>
        </p>
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-track px-2.5 py-1 text-[12px] text-muted">
          <span className="size-1.5 rounded-full bg-amber-500" />
          Encuesta del CIS, no es un resultado.{" "}
          {counting
            ? `Comparada con el ${national!.escrutado.toLocaleString("es-ES", { maximumFractionDigits: 2 })} % escrutado: puede cambiar.`
            : "El resultado oficial aparecerá con el escrutinio."}
        </p>
      </div>

      {/* Escritorio: cabecera de tabla. Móvil: cada fila es una tarjeta compacta */}
      <div className="hidden border-b border-line pb-2 text-[11px] font-medium uppercase tracking-wider text-subtle lg:grid lg:grid-cols-[minmax(0,13rem)_minmax(0,16rem)_minmax(0,12rem)_minmax(0,1fr)_10rem] lg:gap-x-5">
        <span>Candidatura</span>
        <span>Voto · CIS / real</span>
        <span>Escaños · CIS / real</span>
        <span>Horquilla CIS y resultado</span>
        <span className="text-right">Comparación</span>
      </div>
      <ul className="divide-y divide-line">
        {study.filas.map((row) => {
          const real = row.codigo ? byCode.get(row.codigo) : undefined;
          const color = real?.color ?? "var(--subtle)";
          const hasReal = counting && !!real;
          return (
            <li key={row.nombre} className="py-3 lg:grid lg:grid-cols-[minmax(0,13rem)_minmax(0,16rem)_minmax(0,12rem)_minmax(0,1fr)_10rem] lg:items-center lg:gap-x-5">
              <div className="flex min-w-0 items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: color }} />
                  <span className="truncate text-[14px] font-medium" title={row.nombre}>
                    {row.nombre}
                  </span>
                </span>
                <span className="lg:hidden">{hasReal && <Verdict row={row} real={real} />}</span>
              </div>

              <dl className="mt-1.5 grid grid-cols-2 gap-x-4 text-[12px] tabular-nums lg:contents lg:text-[13px]">
                <div>
                  <dt className="text-subtle lg:sr-only">Voto</dt>
                  <dd>
                    <span className="text-muted">CIS</span> {p1(row.estimacion)}
                    {hasReal && (
                      <>
                        {" · "}
                        <span className="text-muted">Real</span> <span className="font-semibold">{p1(real!.pct)}</span>{" "}
                        <span className="text-subtle">({signed(real!.pct - row.estimacion)})</span>
                      </>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-subtle lg:sr-only">Escaños</dt>
                  <dd>
                    <span className="text-muted">CIS</span> {row.escanos ? `${row.escanos[0]}–${row.escanos[1]}` : "sin estimación"}
                    {hasReal && (
                      <>
                        {" · "}
                        <span className="text-muted">Real</span> <span className="font-semibold">{real!.escanos}</span>
                      </>
                    )}
                  </dd>
                </div>
              </dl>

              <div className="lg:[&>div]:mt-0">
                {row.escanos ? (
                  <RangeTrack range={row.escanos} real={hasReal ? real!.escanos : undefined} max={max} color={color} />
                ) : (
                  <span className="hidden text-[12px] text-subtle lg:inline">—</span>
                )}
              </div>
              <div className="hidden justify-end lg:flex">{hasReal && <Verdict row={row} real={real} />}</div>

              {(row.nota || (counting && row.codigo && !real)) && (
                <details className="mt-1.5 text-[12px] text-subtle lg:col-span-full lg:mt-1">
                  <summary className="cursor-pointer select-none hover:text-muted">Nota sobre la comparación</summary>
                  <p className="mt-1">{row.nota ?? "Esta candidatura no aparece en el escrutinio nacional."}</p>
                </details>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[12px] text-subtle">
        Horquilla sombreada: estimación de escaños del CIS. Punto: escaños del escrutinio oficial.
      </p>
    </section>
  );
}
