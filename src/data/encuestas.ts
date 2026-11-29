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
 * REGLA: la web no inventa ni estima nada. Solo se añaden cifras copiadas de la publicación
 * ORIGINAL del medio (campo `url` obligatorio). Si una encuesta no da todos los partidos,
 * el resto se muestra como "sin dato".
 */
export const POLLS_EMBARGO_UNTIL = "2026-11-29T19:00:00Z"; // 20:00 hora peninsular

export const encuestas: Poll[] = [
  // Ejemplo (sondeo a pie de urna de las 20:00). Copiar las cifras tal cual las publica el medio:
  // {
  //   id: "rtve-sigmados-20h",
  //   medio: "RTVE / FORTA",
  //   empresa: "Sigma Dos",
  //   tipo: "pie-de-urna",
  //   publicado: "2026-11-29T19:00:00Z",
  //   url: "https://www.rtve.es/...",          // enlace a la publicación original
  //   escanos: { PP: [0, 0], PSOE: [0, 0], VOX: [0, 0] },
  // },
];
