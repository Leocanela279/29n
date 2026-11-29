"use client";

import { useMemo, useState } from "react";
import { geoPath } from "d3-geo";
import { geoConicConformalSpain } from "d3-composite-projections";
import { feature } from "topojson-client";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import type { Topology, GeometryCollection } from "topojson-specification";
import provincesTopo from "es-atlas/es/provinces.json";
import type { ScopeResult } from "@/lib/types";
import { fmtPct } from "@/lib/format";

type Props = { id: string; properties: { name: string } };

const W = 640;
const H = 520;

const topo = provincesTopo as unknown as Topology<{ provinces: GeometryCollection<Props["properties"]> }>;
const features = (feature(topo, topo.objects.provinces) as FeatureCollection<Geometry, Props["properties"]>)
  .features as (Feature<Geometry, Props["properties"]> & { id: string })[];

export default function SpainMap({
  provinces,
  selected,
  onSelect,
}: {
  provinces: ScopeResult[];
  selected: string | null;
  onSelect: (code: string | null) => void;
}) {
  const [hover, setHover] = useState<string | null>(null);

  const { path, borders } = useMemo(() => {
    const projection = geoConicConformalSpain().fitSize([W, H], { type: "FeatureCollection", features });
    return { path: geoPath(projection), borders: projection.getCompositionBorders() };
  }, []);

  const byCode = useMemo(() => new Map(provinces.map((p) => [p.code, p])), [provinces]);

  const winner = (code: string) => {
    const p = byCode.get(code);
    if (!p || p.escrutado === 0 || !p.parties.length) return null;
    return [...p.parties].sort((a, b) => b.votos - a.votos)[0];
  };

  const hovered = hover ? byCode.get(hover) : null;
  const hoveredWinner = hover ? winner(hover) : null;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Mapa de provincias por partido ganador">
        {features.map((f) => {
          const w = winner(f.id);
          const isSel = selected === f.id;
          return (
            <path
              key={f.id}
              d={path(f) ?? ""}
              fill={w?.color ?? "var(--seat-empty)"}
              fillOpacity={selected && !isSel ? 0.45 : 1}
              stroke={isSel ? "var(--fg)" : "var(--bg)"}
              strokeWidth={isSel ? 2 : 0.7}
              className="cursor-pointer transition-[fill-opacity,fill] duration-200"
              // El tooltip solo con ratón: en táctil el "hover" se quedaría pegado tras el tap.
              onPointerEnter={(e) => e.pointerType === "mouse" && setHover(f.id)}
              onPointerLeave={() => setHover(null)}
              onClick={() => onSelect(isSel ? null : f.id)}
            >
              <title>{f.properties.name}</title>
            </path>
          );
        })}
        <path d={borders} fill="none" stroke="var(--line-strong)" strokeWidth={1} strokeDasharray="3 3" />
      </svg>
      {hovered && (
        <div className="pointer-events-none absolute left-2 top-2 rounded-lg border border-[var(--line)] bg-[var(--card)] px-3 py-2 text-sm shadow-lg">
          <div className="font-semibold">{hovered.name}</div>
          <div className="text-[var(--muted)]">Escrutado {fmtPct(hovered.escrutado)}</div>
          {hoveredWinner && (
            <div className="mt-1 flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-sm" style={{ background: hoveredWinner.color }} />
              {hoveredWinner.siglas} · {fmtPct(hoveredWinner.pct)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
