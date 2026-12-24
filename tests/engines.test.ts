import { describe, expect, it } from "vitest";
import { d } from "../src/shared/decimal.js";
import {
  addEntry,
  averagePrice,
  emptyPosition,
  grossROI,
} from "../src/modules/trading/domain/position.js";
import {
  exampleConfig as defaults,
  configSchema,
} from "../src/modules/strategy/domain/config.js";
import {
  runBacktest,
  type MarketEvent,
} from "../src/modules/backtesting/domain/backtest.js";
const config = {
  ...defaults,
  spotFeeRate: "0",
  futuresFeeRate: "0",
  slippageRate: "0",
};
const event = (
  day: number,
  price: string,
  rest: Partial<MarketEvent> = {},
): MarketEvent => ({
  time: Date.UTC(2026, 0, day),
  spot: price,
  mark: price,
  execution: price,
  ...rest,
});
describe("financial reference cases", () => {
  it("uses quantity-weighted average, not arithmetic mean of prices", () => {
    const p = addEntry(
      addEntry(emptyPosition(), d(500), d(5), d(50), d(0)),
      d(500),
      d(5),
      d(100),
      d(0),
    );
    expect(p.quantity.toString()).toBe("75");
    expect(averagePrice(p).toNumber()).toBeCloseTo(66.6666666667);
  });
  it("returns 100 USDT and 20% gross ROI at a 4% favorable move", () => {
    const p = addEntry(emptyPosition(), d(500), d(5), d(50), d(0));
    expect(grossROI(p, d(52)).toString()).toBe("0.2");
  });
  it("closes and reinvests profit without counting collateral as extra capital", () => {
    const r = runBacktest({ ...config, initialSpotPrice: "50" }, [
      event(1, "50", { entry: true }),
      event(2, "52"),
    ]);
    expect(r.cycles[0]?.netPnl).toBe("100");
    expect(d(r.additionalSol).mul(52).toNumber()).toBeCloseTo(100);
    expect(r.cash).toBe("0");
    expect(r.snapshots[1]?.equity).toBe("10500");
  });
  it("deducts opening, closing fees and signed funding exactly once", () => {
    const r = runBacktest(
      {
        ...config,
        initialSpotPrice: "50",
        futuresFeeRate: "0.001",
        reinvestmentPercentage: "0",
      },
      [
        event(1, "50", { entry: true }),
        event(2, "52", { fundingRate: "0.001" }),
      ],
    );
    expect(r.cycles[0]?.netPnl).toBe("92.3");
    expect(r.cash).toBe("92.3");
    expect(r.fees).toBe("5.1");
    expect(r.funding).toBe("2.6");
  });
  it("keeps Hold and DCA equal without contributions or futures", () => {
    const r = runBacktest(config, [event(1, "58"), event(2, "40")]);
    expect(r.additionalSol).toBe("0");
    expect(r.snapshots[1]?.equity).toBe(r.snapshots[1]?.benchmarkEquity);
  });
  it("does not treat deposits as investment returns", () => {
    const r = runBacktest(
      { ...config, initialSpotPrice: "50", monthlyContribution: "1000" },
      [
        event(1, "50", { contribution: true }),
        event(2, "50", { contribution: true }),
      ],
    );
    expect(r.capital).toBe("11000");
    expect(r.timeWeightedReturn).toBe("0");
    expect(r.maxDrawdown).toBe("0");
  });
  it("blocks entries at configured limits and permits one daily entry", () => {
    const r = runBacktest({ ...config, maxEntries: 1 }, [
      event(1, "58", { entry: true }),
      event(2, "58", { entry: true }),
    ]);
    expect(r.position.entries).toBe(1);
    const blocked = runBacktest({ ...config, maxCollateralUsage: "0" }, [
      event(1, "58", { entry: true }),
    ]);
    expect(blocked.position.entries).toBe(0);
  });
  it("halts on hypothetical collateral breach and preserves debt instead of erasing it", () => {
    const r = runBacktest({ ...config, stopLossROI: null }, [
      event(1, "58", { entry: true }),
      event(2, "1"),
      event(3, "1", { entry: true }),
    ]);
    expect(r.halted).toBe(true);
    expect(r.cycles[0]?.reason).toBe("model-risk-breach");
    expect(d(r.cash).lt(0)).toBe(true);
    expect(r.position.entries).toBe(0);
  });
  it("rejects invalid config, nonfinite prices and unordered events", () => {
    expect(() =>
      configSchema.parse({ ...config, collateralHaircut: "1.1" }),
    ).toThrow();
    expect(() => runBacktest(config, [event(1, "NaN")])).toThrow();
    expect(() =>
      runBacktest(config, [event(2, "58"), event(1, "58")]),
    ).toThrow();
  });
  it("is deterministic and future events cannot change previous snapshots", () => {
    const events = [event(1, "58", { entry: true }), event(2, "59")];
    const first = runBacktest(config, events);
    expect(runBacktest(config, events)).toEqual(first);
    expect(
      runBacktest(config, [...events, event(3, "65")]).snapshots.slice(0, 2),
    ).toEqual(first.snapshots);
  });
});
