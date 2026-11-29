/**
 * Escenarios de prueba (solo en desarrollo: /api/results?fixture=...).
 * Parten de los datos reales del 23J y los deforman como puede pasar esta noche.
 *
 *   partial  → 4 % escrutado, la mitad de provincias sin datos, siglas largas reales, empate en cabeza
 *   majority → un partido supera los 176
 *   first    → primer envío: muy poco escrutado, una sola provincia con datos
 *   error    → el Ministerio no responde (503)
 */
import type { PartyResult, ResultsPayload, Snapshot } from "./types";

export type Fixture = "partial" | "majority" | "first";
export const FIXTURES: Fixture[] = ["partial", "majority", "first"];

const LONG_SIGLAS = ["COMPROMIS-EUPV-PODEM-ERPV", "NC-BC, PODEMOS, IU, SUMAR", "ESCAÑOS EN BLANCO", "FE de las JONS"];

function setSeats(parties: PartyResult[], seats: Record<string, number>) {
  for (const p of parties) p.escanos = seats[p.siglas] ?? (p.escanos > 0 ? 0 : p.escanos);
  return parties.sort((a, b) => b.escanos - a.escanos || b.votos - a.votos);
}

export function applyFixture(base: ResultsPayload, f: Fixture): ResultsPayload {
  const d: ResultsPayload = structuredClone(base);
  d.mode = "live";
  d.updatedAt = new Date().toISOString();
  const n = d.national;

  if (f === "partial" || f === "first") {
    const pct = f === "first" ? 0.31 : 4.18;
    n.escrutado = pct;
    n.votosTotales = Math.round(n.votosTotales * (pct / 100));
    n.votosBlancos = Math.round(n.votosBlancos * (pct / 100));
    n.votosNulos = Math.round(n.votosNulos * (pct / 100));
    for (const p of n.parties) p.votos = Math.round(p.votos * (pct / 100));
    d.envio = f === "first" ? 1 : 6;
    // Siglas largas reales en partidos pequeños, con un escaño para que salgan en el hemiciclo y los chips
    n.parties.slice(-4).forEach((p, i) => {
      p.siglas = LONG_SIGLAS[i];
      p.nombre = `${LONG_SIGLAS[i]} (candidatura de prueba)`;
    });
    if (f === "partial") {
      setSeats(n.parties, { PP: 128, PSOE: 128, VOX: 41, SUMAR: 27, ERC: 6, "JxCAT - JUNTS": 6, "EH Bildu": 5, "EAJ-PNV": 4, "B.N.G.": 1, CCa: 1, [LONG_SIGLAS[0]]: 2, [LONG_SIGLAS[1]]: 1 });
    } else {
      setSeats(n.parties, { PP: 9, PSOE: 4 });
    }
    d.provinces.forEach((p, i) => {
      const has = f === "first" ? p.code === "42" : i % 2 === 0;
      if (!has) {
        p.escrutado = 0;
        p.participacion = 0;
        p.votosTotales = 0;
        for (const x of p.parties) {
          x.votos = 0;
          x.pct = 0;
          x.escanos = 0;
        }
      } else {
        p.escrutado = f === "first" ? 2.5 : 3 + (i % 9);
      }
    });
    n.participacion = 69.8;
  }

  if (f === "majority") {
    setSeats(n.parties, { PP: 181, PSOE: 104, VOX: 33, SUMAR: 15, ERC: 5, "JxCAT - JUNTS": 5, "EH Bildu": 4, "EAJ-PNV": 3 });
  }

  // Histórico coherente con el escenario
  const seats: Snapshot["seats"] = {};
  const pct: Snapshot["pct"] = {};
  for (const p of n.parties) {
    if (p.escanos > 0) seats[p.siglas] = p.escanos;
    if (p.pct >= 1) pct[p.siglas] = p.pct;
  }
  // Evolución de prueba (solo dev): dos puntos para que el gráfico se pinte
  d.history = [
    { envio: 1, fecha: d.updatedAt, escrutado: n.escrutado / 2, seats, pct },
    { envio: 2, fecha: d.updatedAt, escrutado: n.escrutado, seats, pct },
  ];
  return d;
}
