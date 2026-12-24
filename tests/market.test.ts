import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getHistory,
  getMarket,
} from "../src/modules/market/infrastructure/binance";
import { GET as marketEndpoint } from "../src/pages/api/market";
import { GET as historyEndpoint } from "../src/pages/api/history";

const candle = (time: number, high: string, close = "55", end = time + 1) => [
  time,
  "50",
  high,
  "40",
  close,
  "1000",
  end,
];
afterEach(() => vi.unstubAllGlobals());

describe("public market adapter", () => {
  it("uses exchange highs for ATH and keeps the same live quote for the UI", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        Response.json(
          url.includes("ticker")
            ? { lastPrice: "60", priceChangePercent: "-2.5" }
            : [candle(0, "100"), candle(100, "300")],
        ),
      ),
    );
    expect(await getMarket()).toMatchObject({
      price: 60,
      ath: 300,
      change: -2.5,
    });
  });
  it("excludes the unclosed daily candle", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json([
          candle(0, "60"),
          candle(100, "65", "62"),
          candle(Date.now(), "70", "65", Date.now() + 86400000),
        ]),
      ),
    );
    expect(await getHistory()).toEqual([
      { time: 0, price: 55 },
      { time: 100, price: 62 },
    ]);
  });
  it("rejects invalid data and returns a noncached service error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ lastPrice: "NaN" })),
    );
    // Endpoints do not use request context.
    const response = await marketEndpoint(
      {} as Parameters<typeof marketEndpoint>[0],
    );
    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toHaveProperty("error");
  });
  it("rejects history out of chronological order", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json([candle(100, "60"), candle(0, "60")])),
    );
    const response = await historyEndpoint(
      {} as Parameters<typeof historyEndpoint>[0],
    );
    expect(response.status).toBe(503);
  });
  it("does not fabricate an ATH when history reaches the pagination limit", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        Response.json(
          url.includes("ticker")
            ? { lastPrice: "60", priceChangePercent: "1" }
            : Array.from({ length: 1000 }, (_, i) => candle(i, "100")),
        ),
      ),
    );
    await expect(getMarket()).rejects.toThrow();
  });
});
