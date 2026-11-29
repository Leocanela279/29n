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
import { currentTurnout } from "@/lib/turnout";

export type MapMode = "winner" | "turnout";

type Props = { id: string; properties: { name: string } };

const W = 640;
const H = 520;

const topo = provincesTopo as unknown as Topology<{ provinces: GeometryCollection<Props["properties"]> }>;
const features = (feature(topo, topo.objects.provinces) as FeatureCollection<Geometry, Props["properties"]>)
  .features as (Feature<Geometry, Props["properties"]> & { id: string })[];

/** Escala secuencial de un solo tono, interpolada en OKLab (claro = baja, intenso = alta). */
const seq = (t: number) => `color-mix(in oklab, var(--seq-hi) ${Math.round(Math.min(1, Math.max(0, t)) * 100)}%, var(--seq-lo))`;

export default function SpainMap({
  provinces,
  selected,
  onSelect,
  mode = "winner",
}: {
  provinces: ScopeResult[];
  selected: string | null;
  onSelect: (code: string | null) => void;
  mode?: MapMode;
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

  // Dominio de la escala: mínimo y máximo reales, redondeados a enteros
  const turnout = useMemo(() => {
    const vals = new Map<string, NonNullable<ReturnType<typeof currentTurnout>>>();
    for (const p of provinces) {
      const t = currentTurnout(p);
      if (t) vals.set(p.code, t);
    }
    const nums = [...vals.values()].map((v) => v.value);
    const min = nums.length ? Math.floor(Math.min(...nums)) : 0;
    const max = nums.length ? Math.ceil(Math.max(...nums)) : 100;
    return { vals, min, max: max === min ? min + 1 : max, label: [...vals.values()][0]?.label };
  }, [provinces]);

  const fillFor = (code: string) => {
    if (mode === "turnout") {
      const t = turnout.vals.get(code);
      return t ? seq((t.value - turnout.min) / (turnout.max - turnout.min)) : "var(--seat-empty)";
    }
    return winner(code)?.color ?? "var(--seat-empty)";
  };

  const hovered = hover ? byCode.get(hover) : null;
  const hoveredWinner = hover ? winner(hover) : null;
  const hoveredTurnout = hover ? turnout.vals.get(hover) : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={mode === "turnout" ? "Mapa de participación por provincia" : "Mapa de provincias por partido ganador"}
      >
        {features.map((f) => {
          const isSel = selected === f.id;
          return (
            <path
              key={f.id}
              d={path(f) ?? ""}
              fill={fillFor(f.id)}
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

      {mode === "turnout" && turnout.vals.size > 0 && (
        <div className="mt-2 flex items-center gap-2 text-[11px] tabular-nums text-muted">
          <span>{turnout.min} %</span>
          <span className="h-2 flex-1 rounded-full" style={{ background: `linear-gradient(90deg, ${seq(0)}, ${seq(0.5)}, ${seq(1)})` }} />
          <span>{turnout.max} %</span>
          <span className="text-subtle">· {turnout.label === "Escrutinio" ? "escrutinio" : `avance ${turnout.label}`}</span>
        </div>
      )}

      {hovered && (
        <div className="pointer-events-none absolute left-2 top-2 rounded-lg bg-card px-3 py-2 text-[13px] shadow-[0_0_0_1px_var(--line),0_8px_24px_-8px_rgba(0,0,0,0.25)]">
          <div className="font-semibold">{hovered.name}</div>
          {mode === "turnout" ? (
            hoveredTurnout ? (
              <>
                <div className="tabular-nums">
                  Participación {fmtPct(hoveredTurnout.value)}{" "}
                  <span className="text-muted">({hoveredTurnout.label === "Escrutinio" ? "escrutinio" : hoveredTurnout.label})</span>
                </div>
                {hoveredTurnout.ant !== undefined && (
                  <div className="tabular-nums text-muted">
                    23J {fmtPct(hoveredTurnout.ant)} · {hoveredTurnout.value - hoveredTurnout.ant >= 0 ? "+" : ""}
                    {(hoveredTurnout.value - hoveredTurnout.ant).toLocaleString("es-ES", { maximumFractionDigits: 1 })} pts
                  </div>
                )}
              </>
            ) : (
              <div className="text-muted">Sin datos</div>
            )
          ) : (
            <>
              <div className="text-muted">Escrutado {fmtPct(hovered.escrutado)}</div>
              {hoveredWinner && (
                <div className="mt-1 flex items-center gap-2">
                  <span className="inline-block size-3 rounded-sm" style={{ background: hoveredWinner.color }} />
                  {hoveredWinner.siglas} · {fmtPct(hoveredWinner.pct)}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
