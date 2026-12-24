import type { APIRoute } from "astro";
import { getMarket } from "../../modules/market/infrastructure/binance";

export const prerender = false;
export const GET: APIRoute = async () => {
  try {
    return Response.json(await getMarket(), {
      headers: { "Cache-Control": "public, max-age=30, s-maxage=30" },
    });
  } catch {
    return Response.json(
      {
        error:
          "No pudimos consultar Binance. Intentá actualizar en unos instantes.",
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
};
