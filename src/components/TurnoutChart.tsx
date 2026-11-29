"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ScopeResult } from "@/lib/types";
import { fmtPct } from "@/lib/format";
import { currentTurnout } from "@/lib/turnout";

const pf = (v: unknown) => (typeof v === "number" ? v.toLocaleString("es-ES", { maximumFractionDigits: 1 }) : "");

export default function TurnoutChart({ scope }: { scope: ScopeResult }) {
  const rows = (scope.avances ?? []).map((a) => ({ hora: a.hora, actual: a.participacion || null, ant: a.participacionAnt ?? null }));
  rows.push({
    hora: "Cierre",
    actual: scope.escrutado > 0 && scope.participacion > 0 ? scope.participacion : null,
    ant: scope.participacionAnt ?? null,
  });
  const cur = currentTurnout(scope);
  const delta = cur && cur.ant !== undefined ? cur.value - cur.ant : null;

  if (!rows.some((r) => r.actual)) {
    return <p className="py-10 text-center text-sm text-muted">Aún no hay datos de participación.</p>;
  }

  return (
    <div>
      {cur && (
        <div className="mb-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <span className="text-[28px] font-semibold tracking-tight tabular-nums">{fmtPct(cur.value)}</span>
          <span className="text-[13px] text-muted">{cur.label === "Escrutinio" ? "con el escrutinio" : `a las ${cur.label}`}</span>
          {delta !== null && (
            <span
              className={`rounded-full px-2 py-0.5 text-[12px] font-medium tabular-nums ${
                delta >= 0 ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-rose-500/10 text-rose-700 dark:text-rose-400"
              }`}
            >
              {delta >= 0 ? "+" : ""}
              {delta.toLocaleString("es-ES", { maximumFractionDigits: 1 })} pts vs 23J
            </span>
          )}
        </div>
      )}
      <div className="h-52 w-full sm:h-60">
        <ResponsiveContainer>
          <BarChart data={rows} margin={{ top: 18, right: 4, bottom: 0, left: -24 }} barGap={3} barCategoryGap="28%">
            <CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis dataKey="hora" stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} stroke="var(--muted)" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
            <Tooltip
              cursor={{ fill: "var(--track)" }}
              contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 8, fontSize: 13 }}
              formatter={(v, name) => [v === null ? "—" : `${pf(v)} %`, name === "actual" ? "2026" : "23J 2023"]}
            />
            <Bar dataKey="ant" fill="var(--line-strong)" radius={[4, 4, 0, 0]} isAnimationActive={false}>
              <LabelList dataKey="ant" position="top" fontSize={10} fill="var(--subtle)" formatter={pf} />
            </Bar>
            <Bar dataKey="actual" fill="var(--fg)" radius={[4, 4, 0, 0]} isAnimationActive={false}>
              <LabelList dataKey="actual" position="top" fontSize={11} fontWeight={600} fill="var(--fg)" formatter={pf} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex gap-4 text-[12px] text-muted">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] bg-fg" />2026</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] bg-[var(--line-strong)]" />23J 2023</span>
      </div>
    </div>
  );
}
