import type { Poll } from "@/lib/types";

/**
 * Encuestas y sondeos mostrados en la sección "Sondeos".
 *
 * Para añadir una (p. ej. el sondeo a pie de urna de las 20:00 o una encuesta de Diario AS),
 * copia un bloque, rellena los escaños y haz push: Vercel redespliega en ~1 minuto.
 * Usa las mismas siglas que el Ministerio para que se pinten con su color:
 *   PP, PSOE, VOX, FA (Frente Amplio), PODEMOS, ERC, JxCat, EH BILDU, EAJ-PNV, BNG,
 *   CCa-1ºCAN, UPN-PP, SALF, ADELANTE ANDALUCÍA, COMPROMIS-EUPV-PODEM-ERPV
 * Horquillas: [mín, máx].
 *
 * LOREG art. 69.7: no se pueden difundir sondeos en los 5 días previos ni el propio día
 * hasta el cierre de los colegios. /api/polls no devuelve nada antes de las 20:00.
 *
 * Las cifras preelectorales se han tomado de un resumen de prensa (fuente secundaria);
 * cuando una encuesta no da todos los partidos, el resto se muestra como "sin dato".
 */
export const POLLS_EMBARGO_UNTIL = "2026-11-29T19:00:00Z"; // 20:00 hora peninsular

export const encuestas: Poll[] = [
  // --- Sondeos a pie de urna (20:00). Rellenar cuando se publiquen. ---
  // {
  //   id: "rtve-sigmados-20h",
  //   medio: "RTVE / FORTA",
  //   empresa: "Sigma Dos",
  //   tipo: "pie-de-urna",
  //   publicado: "2026-11-29T19:00:00Z",
  //   escanos: { PP: [0, 0], PSOE: [0, 0], VOX: [0, 0] },
  // },

  // --- Última encuesta de Diario AS: añadir aquí cuando tengamos el enlace. ---

  {
    id: "40db-elpais-ser",
    medio: "El País / Cadena SER",
    empresa: "40dB",
    tipo: "preelectoral",
    trabajoCampo: "10–21 nov · 7.500 entrevistas",
    url: "https://www.eldiariodemadrid.es/politica/ultimas-encuestas-elecciones-generales-29n-40db-gad3-cis-pp-psoe-vox/20261127144438148181.html",
    escanos: { PP: 130, PSOE: 124, VOX: 57, FA: 9 },
  },
  {
    id: "gad3-abc",
    medio: "ABC",
    empresa: "GAD3",
    tipo: "preelectoral",
    publicado: "2026-11-22T00:00:00Z",
    trabajoCampo: "16–19 nov · 1.501 entrevistas",
    url: "https://www.eldiariodemadrid.es/politica/encuestas-elecciones-29n-pp-vox-psoe-cis-gad3-sigma-dos/20261127174742148213.html",
    escanos: { PP: 131, PSOE: 110, VOX: 63, FA: 14, "ADELANTE ANDALUCÍA": 3 },
  },
  {
    id: "sigmados-elmundo",
    medio: "El Mundo",
    empresa: "Sigma Dos",
    tipo: "preelectoral",
    publicado: "2026-11-22T00:00:00Z",
    url: "https://www.eldiariodemadrid.es/politica/encuestas-elecciones-29n-pp-vox-psoe-cis-gad3-sigma-dos/20261127174742148213.html",
    escanos: { PP: [126, 132], VOX: [57, 62] },
  },
];
