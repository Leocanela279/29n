import { connection } from "next/server";
import { encuestas, POLLS_EMBARGO_UNTIL } from "@/data/encuestas";
import { CIS_PREELECTORAL } from "@/data/cis";

// Ni los sondeos ni la estimación del CIS salen del servidor antes del cierre de los colegios (LOREG art. 69.7).
export async function GET() {
  await connection();
  const embargo = Date.now() < Date.parse(POLLS_EMBARGO_UNTIL);
  return Response.json(
    { embargo, until: POLLS_EMBARGO_UNTIL, polls: embargo ? [] : encuestas, cis: embargo ? null : CIS_PREELECTORAL },
    { headers: { "Cache-Control": embargo ? "public, s-maxage=10" : "public, s-maxage=30, stale-while-revalidate=30" } },
  );
}
