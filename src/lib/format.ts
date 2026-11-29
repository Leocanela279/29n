const nf = new Intl.NumberFormat("es-ES");
const pf = new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fmtInt = (n: number) => nf.format(n);
export const fmtPct = (n: number) => `${pf.format(n)} %`;
export const fmtTime = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Europe/Madrid" })
    : "—";

/** Posición izquierda→derecha en el hemiciclo (aproximada). */
const ORDER: [RegExp, number][] = [
  [/BNG|B\.N\.G/, 1],
  [/BILDU/, 2],
  [/ERC|ESQUERRA/, 3],
  [/^PODEMOS$/, 4],
  [/COMPROM/, 4.5],
  [/SUMAR|^FA$|FRENTE AMPLIO/, 5],
  [/PSOE|PSC|PSDEG|PSE/, 6],
  [/GBAI|GEROA/, 7],
  [/CCA|CC\b|COALICI/, 8],
  [/PNV/, 9],
  [/JUNTS|JXCAT/, 10],
  [/UPN|U\.P\.N/, 11],
  [/^PP$|PARTIDO POPULAR|PP\b/, 12],
  [/SALF|SE ACAB/, 13],
  [/VOX/, 14],
];

export function ideologyRank(siglas: string): number {
  const s = siglas.toUpperCase();
  for (const [re, r] of ORDER) if (re.test(s)) return r;
  return 7.5;
}

/** Texto legible sobre un color de fondo. */
export function textOn(hex: string): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 160 ? "#111" : "#fff";
}
