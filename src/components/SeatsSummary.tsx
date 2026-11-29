"use client";

import type { PartyResult } from "@/lib/types";
import { fmtPct } from "@/lib/format";

/**
 * Debajo del hemiciclo: quién lidera / gana, si hay mayoría absoluta,
 * y una calculadora de pactos (tocar partidos para sumar escaños).
 */
export default function SeatsSummary({
  parties,
  escrutado,
  total = 350,
  selected,
  onToggle,
  onClear,
}: {
  parties: PartyResult[];
  escrutado: number;
  total?: number;
  selected: Set<string>;
  onToggle: (code: string) => void;
  onClear: () => void;
}) {
  const withSeats = parties.filter((p) => p.escanos > 0).sort((a, b) => b.escanos - a.escanos || b.votos - a.votos);
  if (!withSeats.length) return null;

  const majority = Math.floor(total / 2) + 1;
  const [leader, second] = withSeats;
  const tie = second && second.escanos === leader.escanos;
  const final = escrutado >= 100;
  const sum = withSeats.filter((p) => selected.has(p.code)).reduce((a, p) => a + p.escanos, 0);
  const reaches = sum >= majority;

  return (
    <div className="mt-4 space-y-4">
      {/* Ganador */}
      <div className="flex items-start gap-3 rounded-xl bg-track p-3">
        <span className="mt-1 size-3 shrink-0 rounded-[4px]" style={{ background: leader.color }} />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold leading-snug">
            {tie ? (
              <>Empate a {leader.escanos} escaños entre {leader.siglas} y {second.siglas}</>
            ) : (
              <>
                {final ? "Gana" : "Lidera"} {leader.siglas} con {leader.escanos} {leader.escanos === 1 ? "escaño" : "escaños"}
              </>
            )}
          </p>
          <p className="mt-0.5 text-[13px] text-muted">
            {leader.escanos >= majority
              ? "Mayoría absoluta"
              : `Sin mayoría absoluta · ${majority - leader.escanos === 1 ? "le falta 1" : `le faltan ${majority - leader.escanos}`} para ${majority}`}
            {" · "}
            {final ? "100 % escrutado, resultado provisional" : `${fmtPct(escrutado)} escrutado, puede cambiar`}
          </p>
        </div>
        {leader.escanos >= majority && (
          <span className="shrink-0 rounded-full bg-fg px-2 py-0.5 text-[11px] font-semibold text-bg">Mayoría</span>
        )}
      </div>

      {/* Calculadora de pactos */}
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-[12px] text-muted">Toca partidos para sumar escaños</p>
          {selected.size > 0 && (
            <button type="button" onClick={onClear} className="-my-1 py-1 text-[12px] font-medium text-muted hover:text-fg">
              Limpiar
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {withSeats.map((p) => {
            const on = selected.has(p.code);
            return (
              <button
                key={p.code}
                type="button"
                aria-pressed={on}
                onClick={() => onToggle(p.code)}
                className={`chip inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium ${
                  on ? "bg-fg text-bg" : "text-muted shadow-[0_0_0_1px_var(--line-strong)]"
                }`}
              >
                <span className="size-2 rounded-full" style={{ background: p.color, boxShadow: on ? "0 0 0 1.5px var(--bg)" : undefined }} />
                {p.siglas}
                <span className={`tabular-nums ${on ? "" : "text-fg"}`}>{p.escanos}</span>
              </button>
            );
          })}
        </div>

        {selected.size > 0 && (
          <div className="enter mt-3">
            <div className="relative h-2 overflow-hidden rounded-full bg-track">
              <div
                className="bar-fill h-full w-full rounded-full"
                style={{ transform: `scaleX(${Math.min(sum, total) / total})`, background: reaches ? "var(--live)" : "var(--fg)" }}
              />
              <span className="absolute inset-y-0 w-px bg-subtle" style={{ left: `${(majority / total) * 100}%` }} aria-hidden />
            </div>
            <p className="mt-1.5 text-[13px]">
              <span className="font-semibold tabular-nums">{sum}</span> escaños{" "}
              {reaches ? (
                <span className="text-emerald-600 dark:text-emerald-400">· alcanzan la mayoría absoluta</span>
              ) : (
                <span className="text-muted">· {majority - sum === 1 ? "falta 1" : `faltan ${majority - sum}`} para {majority}</span>
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
