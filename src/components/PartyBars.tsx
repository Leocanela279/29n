"use client";

import { useState } from "react";
import type { PartyResult } from "@/lib/types";
import { fmtInt, fmtPct } from "@/lib/format";
import { Num } from "./ui";

function Delta({ now, before }: { now: number; before?: number }) {
  if (before === undefined) return null;
  const d = now - before;
  if (d === 0) return <span className="text-subtle">=</span>;
  return (
    <span className={d > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
      {d > 0 ? `+${d}` : d}
    </span>
  );
}

export default function PartyBars({ parties, showDelta }: { parties: PartyResult[]; showDelta: boolean }) {
  const [all, setAll] = useState(false);
  const isMain = (p: PartyResult) => p.escanos > 0 || p.pct >= 1;
  const main = parties.filter(isMain);
  const rest = parties.filter((p) => !isMain(p));
  const list = all ? [...main, ...rest] : main;
  const max = Math.max(1, ...parties.map((p) => p.pct));

  if (!parties.length || parties.every((p) => p.votos === 0)) {
    return <p className="py-10 text-center text-sm text-muted">Aún no hay votos escrutados.</p>;
  }

  return (
    <div>
      <div className="grid grid-cols-[1fr_3.5rem_4.5rem] gap-x-3 border-b border-line pb-2 text-[11px] font-medium uppercase tracking-wider text-subtle">
        <span>Candidatura</span>
        <span className="text-right">Esc.</span>
        <span className="text-right">Votos</span>
      </div>
      <ul>
        {list.map((p) => (
          <li key={p.code} className="grid grid-cols-[1fr_3.5rem_4.5rem] items-center gap-x-3 border-b border-line py-2.5 last:border-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: p.color }} />
                <span className="truncate text-[14px] font-medium" title={p.nombre}>
                  {p.siglas}
                </span>
              </div>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-track">
                <div className="bar-fill h-full w-full rounded-full" style={{ background: p.color, transform: `scaleX(${p.pct / max})` }} />
              </div>
            </div>
            <div className="text-right leading-tight">
              <Num value={p.escanos} className="text-lg font-semibold" />
              {showDelta && (
                <div className="text-[11px] tabular-nums">
                  <Delta now={p.escanos} before={p.escanosAnt} />
                </div>
              )}
            </div>
            <div className="text-right leading-tight">
              <Num value={p.pct} className="text-[14px]">{fmtPct(p.pct)}</Num>
              <div className="text-[11px] tabular-nums text-subtle">{fmtInt(p.votos)}</div>
            </div>
          </li>
        ))}
      </ul>
      {rest.length > 0 && (
        <button type="button" onClick={() => setAll(!all)} className="btn btn-secondary mt-3 h-8 w-full text-[13px]">
          {all ? "Mostrar menos" : `Mostrar ${rest.length} candidaturas más`}
        </button>
      )}
    </div>
  );
}
