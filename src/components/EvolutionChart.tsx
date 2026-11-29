"use client";

import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Snapshot } from "@/lib/types";

export default function EvolutionChart({
  history,
  colors,
  metric,
}: {
  history: Snapshot[];
  colors: Record<string, string>;
  metric: "seats" | "pct";
}) {
  if (history.length < 2) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-[var(--line)] p-6 text-center text-sm text-[var(--muted)]">
        La evolución aparecerá en cuanto haya al menos dos actualizaciones del escrutinio.
      </div>
    );
  }
  const last = history[history.length - 1][metric];
  const keys = Object.keys(last)
    .sort((a, b) => last[b] - last[a])
    .slice(0, 8);
  const data = history.map((h) => ({ escrutado: +h.escrutado.toFixed(1), ...h[metric] }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -12 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis
            dataKey="escrutado"
            type="number"
            domain={[0, 100]}
            tickFormatter={(v) => `${v}%`}
            stroke="var(--muted)"
            fontSize={12}
          />
          <YAxis stroke="var(--muted)" fontSize={12} tickFormatter={(v) => (metric === "pct" ? `${v}%` : `${v}`)} />
          {metric === "seats" && <ReferenceLine y={176} stroke="var(--muted)" strokeDasharray="4 4" label={{ value: "176", fill: "var(--muted)", fontSize: 11, position: "right" }} />}
          <Tooltip
            contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 8, fontSize: 13 }}
            labelFormatter={(v) => `Escrutado ${v}%`}
            formatter={(v, name) => [metric === "pct" ? `${Number(v).toFixed(2)} %` : `${v} escaños`, name]}
          />
          {keys.map((k) => (
            <Line key={k} type="monotone" dataKey={k} stroke={colors[k] ?? "#888"} strokeWidth={2.5} dot={false} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
