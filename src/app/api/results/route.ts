import type { NextRequest } from "next/server";
import { demoHistory, fetchInterior, toSnapshot } from "@/lib/interior";
import { saveAndLoadHistory } from "@/lib/history";
import type { ResultsPayload } from "@/lib/types";

// El CDN de Vercel sirve la misma respuesta durante 15 s a todos los usuarios,
// así el Ministerio recibe como mucho unas pocas peticiones por minuto.
const CACHE = "public, max-age=0, s-maxage=15, stale-while-revalidate=45";

export async function GET(req: NextRequest) {
  const demo = req.nextUrl.searchParams.get("demo") === "1";
  try {
    const data = await fetchInterior(demo);
    const snap = toSnapshot(data);
    const history = demo ? demoHistory(snap) : await saveAndLoadHistory(snap);
    const body: ResultsPayload = { ...data, history };
    return Response.json(body, { headers: { "Cache-Control": CACHE } });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 502, headers: { "Cache-Control": "public, s-maxage=5" } },
    );
  }
}
