import { getHistory, getMarket } from "./binance";
import { historySchema, marketSchema } from "../domain/market";

async function read(path: string, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(`${import.meta.env.BASE_URL}api/${path}`, {
    signal: signal ?? null,
  });
  if (!response.ok) throw new Error("Mercado no disponible");
  return response.json();
}

export async function loadMarket(signal?: AbortSignal) {
  if (import.meta.env.PUBLIC_DEPLOY_TARGET === "github-pages") {
    return getMarket(signal);
  }
  return marketSchema.parse(await read("market", signal));
}

export async function loadHistory(signal?: AbortSignal) {
  if (import.meta.env.PUBLIC_DEPLOY_TARGET === "github-pages") {
    return getHistory(signal);
  }
  return historySchema.parse(await read("history", signal));
}
