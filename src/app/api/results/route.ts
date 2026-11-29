import type { NextRequest } from "next/server";
import { fetchInterior, toSnapshot } from "@/lib/interior";
import { saveAndLoadHistory } from "@/lib/history";
import type { ResultsPayload } from "@/lib/types";

/**
 * Regla del portal: solo se exponen datos oficiales del Ministerio del Interior.
 * Si el Ministerio no responde, se devuelve un error y la web muestra un mensaje de espera.
 * Nunca hay datos de reserva, simulados ni estimados.
 */

// El CDN de Vercel comparte la respuesta oficial 15 s entre todos los usuarios.
const CACHE = "public, max-age=0, s-maxage=15, stale-while-revalidate=15";
const DEV = process.env.NODE_ENV !== "production";

async function fetchWithRetry(demo: boolean) {
  try {
    return await fetchInterior(demo);
  } catch {
    await new Promise((r) => setTimeout(r, 400));
    return fetchInterior(demo);
  }
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;

  // Solo en desarrollo: escenarios de prueba y demo con los resultados de 2023. En producción se ignoran.
  if (DEV) {
    const fixture = params.get("fixture");
    if (fixture) {
      const { applyFixture, FIXTURES } = await import("@/lib/fixtures");
      if (fixture === "error") return Response.json({ error: "unavailable" }, { status: 503 });
      if ((FIXTURES as string[]).includes(fixture)) {
        const base = await fetchInterior(true);
        return Response.json(applyFixture({ ...base, history: [] }, fixture as never), { headers: { "Cache-Control": "no-store" } });
      }
    }
  }
  const demo = DEV && params.get("demo") === "1";

  try {
    const data = await fetchWithRetry(demo);
    const history = demo ? [] : await saveAndLoadHistory(toSnapshot(data));
    const body: ResultsPayload = { ...data, history };
    return Response.json(body, { headers: { "Cache-Control": CACHE } });
  } catch (e) {
    console.error("[results] Ministerio no disponible:", e instanceof Error ? e.message : e);
    return Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "public, s-maxage=5" } });
  }
}
