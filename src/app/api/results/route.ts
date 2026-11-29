import type { NextRequest } from "next/server";
import { demoHistory, fetchInterior, toSnapshot } from "@/lib/interior";
import { saveAndLoadHistory } from "@/lib/history";
import type { ResultsPayload } from "@/lib/types";

// El CDN de Vercel sirve la misma respuesta durante 15 s a todos los usuarios,
// así el Ministerio recibe como mucho unas pocas peticiones por minuto.
const CACHE = "public, max-age=0, s-maxage=15, stale-while-revalidate=60";

// Última respuesta buena por instancia: si el Ministerio falla un momento,
// seguimos sirviendo el último dato en vez de dejar la página vacía.
const lastGood: Partial<Record<"live" | "demo", ResultsPayload>> = {};

async function fetchWithRetry(demo: boolean) {
  try {
    return await fetchInterior(demo);
  } catch {
    await new Promise((r) => setTimeout(r, 400));
    return fetchInterior(demo);
  }
}

export async function GET(req: NextRequest) {
  const demo = req.nextUrl.searchParams.get("demo") === "1";
  const key = demo ? "demo" : "live";
  try {
    const data = await fetchWithRetry(demo);
    const snap = toSnapshot(data);
    const history = demo ? demoHistory(snap) : await saveAndLoadHistory(snap);
    const body: ResultsPayload = { ...data, history };
    lastGood[key] = body;
    return Response.json(body, { headers: { "Cache-Control": CACHE } });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    const prev = lastGood[key];
    if (prev) {
      return Response.json({ ...prev, stale: true, error: message }, { headers: { "Cache-Control": "public, s-maxage=5" } });
    }
    return Response.json({ error: message }, { status: 502, headers: { "Cache-Control": "public, s-maxage=5" } });
  }
}
