import { exampleConfig } from "../src/modules/strategy/domain/config.js";
import { runBacktest } from "../src/modules/backtesting/domain/backtest.js";
const result = runBacktest(
  exampleConfig,
  ["58", "57", "59", "61", "48"].map((price, index) => ({
    time: Date.UTC(2026, 0, index + 1),
    spot: price,
    mark: price,
    execution: price,
    entry: true,
  })),
);
console.log(JSON.stringify(result, null, 2));
