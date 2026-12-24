import type { APIRoute } from "astro";
import { getHistory } from "../../modules/market/infrastructure/binance";

export const prerender = false;
export const GET: APIRoute = async () => {
  try {
    return Response.json(await getHistory(), {
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600" },
    });
  } catch {
    return Response.json(
      { error: "Historial no disponible" },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
};
