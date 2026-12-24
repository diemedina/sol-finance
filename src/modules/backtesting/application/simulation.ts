import { d } from "../../../shared/decimal";
import { runBacktest, type MarketEvent } from "../domain/backtest";
import type { StrategyConfig } from "../../strategy/domain/config";
export type Scenario = "lateral" | "bull" | "bear";
export interface SimulationRequest {
  config: StrategyConfig;
  scenario: Scenario;
}
export type SimulationResult = Omit<
  ReturnType<typeof runBacktest>,
  "position"
> & {
  position: { quantity: string; margin: string; entries: number };
  scenario: Scenario;
  config: StrategyConfig;
};
export type WorkerResponse =
  { ok: true; result: SimulationResult } | { ok: false; message: string };
/** Synthetic observations, not candles or a historical market reconstruction. */
export function simulate({
  config,
  scenario,
}: SimulationRequest): SimulationResult {
  const events: MarketEvent[] = [];
  for (let index = 0; index < 720; index++) {
    const progress = index / 719;
    const trend =
      scenario === "bull"
        ? progress * 0.65
        : scenario === "bear"
          ? -progress * 0.65
          : 0;
    const factor =
      1 +
      trend +
      Math.sin(index * 0.13) * 0.035 +
      Math.sin(index * 0.037) * 0.025;
    const price = d(config.initialSpotPrice).mul(factor.toFixed(8)).toString();
    const time = Date.UTC(2026, 0, 1) + index * 6 * 60 * 60 * 1000;
    const date = new Date(time);
    events.push({
      time,
      spot: price,
      mark: price,
      execution: price,
      entry: index % 4 === 0,
      contribution:
        index > 0 && date.getUTCDate() === 1 && date.getUTCHours() === 0,
      fundingRate: "0.0001",
    });
  }
  const result = runBacktest(config, events);
  return {
    ...result,
    config,
    position: {
      quantity: result.position.quantity.toString(),
      margin: result.position.margin.toString(),
      entries: result.position.entries,
    },
    scenario,
  };
}
