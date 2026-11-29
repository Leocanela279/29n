import { connection } from "next/server";
import { encuestas, POLLS_EMBARGO_UNTIL } from "@/data/encuestas";

// Los sondeos no salen del servidor antes del cierre de los colegios (LOREG art. 69.7).
export async function GET() {
  await connection();
  const until = Date.parse(POLLS_EMBARGO_UNTIL);
  const embargo = Date.now() < until;
  return Response.json(
    { embargo, until: POLLS_EMBARGO_UNTIL, polls: embargo ? [] : encuestas },
    { headers: { "Cache-Control": embargo ? "public, s-maxage=10" : "public, s-maxage=30, stale-while-revalidate=60" } },
  );
}
