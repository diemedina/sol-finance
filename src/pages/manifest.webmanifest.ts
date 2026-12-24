import type { APIRoute } from "astro";

export const GET: APIRoute = () => {
  const base = import.meta.env.BASE_URL;
  return Response.json(
    {
      id: base,
      name: "Solfolio · Portfolio de SOL",
      short_name: "Solfolio",
      description: "Tu tenencia de SOL y su valor actual, en un solo lugar.",
      lang: "es-AR",
      start_url: base,
      scope: base,
      display: "standalone",
      background_color: "#060d14",
      theme_color: "#060d14",
      icons: [
        {
          src: `${base}icons/icon-192.png`,
          sizes: "192x192",
          type: "image/png",
          purpose: "any",
        },
        {
          src: `${base}icons/icon-512.png`,
          sizes: "512x512",
          type: "image/png",
          purpose: "any",
        },
        {
          src: `${base}icons/icon-maskable-512.png`,
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
};
