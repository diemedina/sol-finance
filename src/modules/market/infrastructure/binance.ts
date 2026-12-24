import { z } from "zod";
import {
  historySchema,
  marketSchema,
  type Market,
  type PricePoint,
} from "../domain/market";

const BASE = "https://data-api.binance.vision/api/v3";
const positive = z.coerce.number().positive();
const tickerSchema = z.object({
  lastPrice: positive,
  priceChangePercent: z.coerce.number(),
});
const candleSchema = z
  .tuple([
    z.number().int().nonnegative(),
    positive,
    positive,
    positive,
    positive,
    z.unknown(),
    z.number().int().nonnegative(),
  ])
  .rest(z.unknown());
const candlesSchema = z.array(candleSchema).min(1).max(999);

async function read(path: string): Promise<unknown> {
  const response = await fetch(`${BASE}/${path}`, {
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Binance no disponible");
  return response.json();
}

export async function getMarket(): Promise<Market> {
  const [rawTicker, rawCandles] = await Promise.all([
    read("ticker/24hr?symbol=SOLUSDT"),
    read("klines?symbol=SOLUSDT&interval=1M&startTime=0&limit=1000"),
  ]);
  const ticker = tickerSchema.parse(rawTicker);
  const candles = candlesSchema.parse(rawCandles);
  const ath = Math.max(...candles.map((candle) => candle[2]));
  return marketSchema.parse({
    price: ticker.lastPrice,
    ath: Math.max(ath, ticker.lastPrice),
    change: ticker.priceChangePercent,
    updatedAt: new Date().toISOString(),
  });
}

export async function getHistory(): Promise<PricePoint[]> {
  const candles = candlesSchema.parse(
    await read("klines?symbol=SOLUSDT&interval=1d&limit=366"),
  );
  return historySchema.parse(
    candles
      .filter((candle) => candle[6] < Date.now())
      .map((candle) => ({ time: candle[0], price: candle[4] })),
  );
}
