/**
 * Estimación del CIS — Estudio nº 3584 "Preelectoral Elecciones Generales 2026" (octubre 2026).
 * Cifras copiadas TAL CUAL de la tabla "Resultados para el total nacional" del PDF oficial:
 *   https://www.cis.es/documents/d/guest/3584_estimacion-pdf
 * No se recalcula ni se suma nada. Es una ENCUESTA, no un resultado.
 *
 * `codigo` es el código de candidatura del Ministerio del Interior (convocatoria 11-26) con el
 * que se compara cada fila en el escrutinio. `null` = sin correspondencia directa (no se compara).
 * `nota` explica los casos que no son 1:1, para que la comparación sea transparente.
 */
export type CisRow = {
  nombre: string;
  /** Estimación de voto CIS, % sobre voto válido */
  estimacion: number;
  /** Estimación de escaños del CIS [mín, máx]; null si el CIS no la da */
  escanos: [number, number] | null;
  codigo: string | null;
  nota?: string;
};

export type CisStudy = {
  estudio: number;
  titulo: string;
  fecha: string;
  entrevistas: number;
  url: string;
  pagina: string;
  filas: CisRow[];
};

export const CIS_PREELECTORAL: CisStudy = {
  estudio: 3584,
  titulo: "Preelectoral Elecciones Generales 2026",
  fecha: "Octubre 2026",
  entrevistas: 45074,
  url: "https://www.cis.es/documents/d/guest/3584_estimacion-pdf",
  pagina: "https://www.cis.es/es/w/avance-de-resultados-del-estudio-3584-preelectoral-elecciones-generales-2026-.-fichero-de-microdatos",
  filas: [
    { nombre: "PSOE", estimacion: 33.3, escanos: [134, 143], codigo: "1" },
    { nombre: "PP", estimacion: 25.5, escanos: [98, 106], codigo: "7", nota: "En el escrutinio, UPN-PP (Navarra) figura como candidatura aparte y no se suma al PP." },
    { nombre: "VOX", estimacion: 18.4, escanos: [57, 65], codigo: "6" },
    { nombre: "Frente Amplio", estimacion: 4.7, escanos: [7, 11], codigo: "13", nota: "En el escrutinio, Frente Amplio agrupa sus marcas regionales, incluida Ara Més-Front Ampli, que el CIS estima aparte." },
    { nombre: "ERC-Podemos", estimacion: 3.1, escanos: [10, 14], codigo: "43", nota: "ERC y Podemos no concurren en coalición; el CIS los agrupa por su campaña conjunta en Cataluña. En el escrutinio se compara con ERC." },
    { nombre: "EH-Bildu", estimacion: 1.8, escanos: [7, 10], codigo: "133" },
    { nombre: "Compromís: Front Valencià", estimacion: 1.6, escanos: [4, 6], codigo: "77" },
    { nombre: "Adelante Andalucía", estimacion: 1.5, escanos: [3, 4], codigo: "4" },
    { nombre: "Junts", estimacion: 1.2, escanos: [2, 4], codigo: "42" },
    { nombre: "Podemos", estimacion: 1.1, escanos: [0, 1], codigo: "12" },
    { nombre: "BNG", estimacion: 1.0, escanos: [2, 3], codigo: "109" },
    { nombre: "EAJ-PNV", estimacion: 0.7, escanos: [2, 4], codigo: "70" },
    { nombre: "UPC", estimacion: 0.4, escanos: [0, 2], codigo: "30" },
    { nombre: "Ara Més-Front Ampli", estimacion: 0.2, escanos: [0, 1], codigo: null, nota: "En el escrutinio está incluida dentro de Frente Amplio." },
    { nombre: "SALF", estimacion: 1.4, escanos: null, codigo: "3" },
    { nombre: "CC-Municipalistas Primero Canarias", estimacion: 0.2, escanos: null, codigo: "28" },
  ],
};
