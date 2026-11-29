"use client";

import { useMemo } from "react";
import type { PartyResult } from "@/lib/types";
import { ideologyRank } from "@/lib/format";

const ROWS = 12;
const R0 = 0.38; // radio interior relativo

function seatPositions(total: number) {
  const radii = Array.from({ length: ROWS }, (_, i) => R0 + ((1 - R0) * i) / (ROWS - 1));
  const sum = radii.reduce((a, b) => a + b, 0);
  const counts = radii.map((r) => Math.round((total * r) / sum));
  counts[ROWS - 1] += total - counts.reduce((a, b) => a + b, 0);
  const seats: { x: number; y: number; a: number }[] = [];
  radii.forEach((r, i) => {
    const n = counts[i];
    for (let j = 0; j < n; j++) {
      const a = n === 1 ? Math.PI / 2 : Math.PI - (Math.PI * j) / (n - 1);
      seats.push({ x: r * Math.cos(a), y: r * Math.sin(a), a });
    }
  });
  return seats.sort((p, q) => q.a - p.a);
}

export default function Hemicycle({ parties, total = 350 }: { parties: PartyResult[]; total?: number }) {
  const seats = useMemo(() => seatPositions(total), [total]);
  const majority = Math.floor(total / 2) + 1;

  const fill = useMemo(() => {
    const ordered = parties.filter((p) => p.escanos > 0).sort((a, b) => ideologyRank(a.siglas) - ideologyRank(b.siglas));
    const colors: string[] = [];
    for (const p of ordered) for (let i = 0; i < p.escanos; i++) colors.push(p.color);
    return colors;
  }, [parties]);

  const assigned = fill.length;
  const dot = ((1 - R0) / (ROWS - 1)) * 0.4;

  return (
    <figure className="w-full">
      <svg viewBox="-1.05 -1.05 2.1 1.12" className="w-full" role="img" aria-label={`Hemiciclo: ${assigned} de ${total} escaños asignados`}>
        <g transform="scale(1,-1)">
          {seats.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={dot} fill={fill[i] ?? "var(--seat-empty)"} style={{ transition: "fill 300ms ease" }} />
          ))}
          <line x1={0} y1={R0 - 0.03} x2={0} y2={1.04} stroke="var(--subtle)" strokeWidth={0.005} strokeDasharray="0.015 0.012" />
        </g>
        <text x={0} y={-0.1} textAnchor="middle" fontSize={0.16} fontWeight={600} letterSpacing={-0.006} fill="var(--fg)" style={{ fontVariantNumeric: "tabular-nums" }}>
          {assigned}
        </text>
        <text x={0} y={-0.01} textAnchor="middle" fontSize={0.055} fill="var(--muted)">
          de {total} · mayoría {majority}
        </text>
      </svg>
    </figure>
  );
}
