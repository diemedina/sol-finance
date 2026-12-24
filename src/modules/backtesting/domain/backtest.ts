import { d, Decimal } from "../../../shared/decimal";
import {
  configSchema,
  type StrategyConfig,
} from "../../strategy/domain/config";
import { exitSignal } from "../../strategy/domain/strategy";
import {
  addEntry,
  emptyPosition,
  unrealizedPnl,
} from "../../trading/domain/position";
import { canEnter, riskSnapshot } from "../../risk/domain/risk";
/** Explicit observed events; never infer intrabar ordering from OHLC. */
export interface MarketEvent {
  time: number;
  spot: string;
  mark: string;
  execution: string;
  contribution?: boolean;
  entry?: boolean;
  fundingRate?: string;
}
export function runBacktest(
  input: StrategyConfig,
  events: readonly MarketEvent[],
) {
  const c = configSchema.parse(input);
  let sol = d(c.initialCapital).div(
    d(c.initialSpotPrice)
      .mul(d(1).plus(c.slippageRate))
      .mul(d(1).plus(c.spotFeeRate)),
  );
  let benchmark = sol;
  const hold = sol;
  let cash = d(0),
    capital = d(c.initialCapital),
    fees = sol
      .mul(c.initialSpotPrice)
      .mul(d(1).plus(c.slippageRate))
      .mul(c.spotFeeRate),
    funding = d(0),
    realized = d(0);
  let position = emptyPosition(),
    last = -Infinity,
    lastEntryDay = "",
    lastContributionMonth = "";
  let peakUnits = d(1),
    maxDrawdown = d(0),
    units = capital,
    priorEquity = capital;
  let halted = false;
  const cycles: {
    time: number;
    reason: string;
    netPnl: string;
    entries: number;
  }[] = [];
  const snapshots: {
    time: number;
    sol: string;
    equity: string;
    benchmarkEquity: string;
    holdEquity: string;
    drawdown: string;
  }[] = [];
  for (const e of events) {
    if (
      !Number.isSafeInteger(e.time) ||
      e.time <= last ||
      !Number.isFinite(new Date(e.time).getTime())
    )
      throw new Error(
        "Events must have strictly increasing valid millisecond timestamps",
      );
    last = e.time;
    const spot = d(e.spot),
      mark = d(e.mark),
      execution = d(e.execution);
    if (![spot, mark, execution].every((p) => p.isFinite() && p.gt(0)))
      throw new Error("Prices must be finite and positive");
    const date = new Date(e.time).toISOString(),
      day = date.slice(0, 10),
      month = date.slice(0, 7);
    // External funding applies only to the position held before this observation.
    if (e.fundingRate !== undefined) {
      const rate = d(e.fundingRate);
      if (!rate.isFinite()) throw new Error("Invalid funding rate");
      const payment = position.quantity.mul(mark).mul(rate);
      cash = cash.minus(payment);
      funding = funding.plus(payment);
      position.funding = position.funding.plus(payment);
    }
    // Value units immediately before contributions so deposits do not count as returns.
    if (e.contribution && month !== lastContributionMonth) {
      lastContributionMonth = month;
      const contribution = d(c.monthlyContribution);
      const before = sol
        .mul(spot)
        .plus(cash)
        .plus(unrealizedPnl(position, mark));
      if (before.lte(0) && contribution.gt(0))
        throw new Error("Cannot unitize contribution into insolvent portfolio");
      if (contribution.gt(0))
        units = units.plus(contribution.div(before.div(units)));
      const bought = contribution.div(
        spot.mul(d(1).plus(c.slippageRate)).mul(d(1).plus(c.spotFeeRate)),
      );
      sol = sol.plus(bought);
      benchmark = benchmark.plus(bought);
      capital = capital.plus(contribution);
      fees = fees.plus(
        bought.mul(spot).mul(d(1).plus(c.slippageRate)).mul(c.spotFeeRate),
      );
    }
    const breached = riskSnapshot(sol, cash, position, mark, c, spot).breached;
    const signal = breached
      ? "model-risk-breach"
      : exitSignal(position, mark, c);
    if (signal && position.entries) {
      const fill = execution.mul(d(1).minus(c.slippageRate));
      const closingFee = position.quantity.mul(fill).mul(c.futuresFeeRate);
      const pnl = unrealizedPnl(position, fill);
      cash = cash.plus(pnl).minus(closingFee);
      fees = fees.plus(closingFee);
      const net = pnl
        .minus(closingFee)
        .minus(position.openingFees)
        .minus(position.funding);
      realized = realized.plus(net);
      cycles.push({
        time: e.time,
        reason: signal,
        netPnl: net.toString(),
        entries: position.entries,
      });
      position = emptyPosition();
      if (breached) halted = true;
      // Positive net cycle gains only; no synthetic borrowing for reinvestment.
      const budget = Decimal.min(
        Decimal.max(0, cash),
        Decimal.max(0, net).mul(c.reinvestmentPercentage),
      );
      const bought = budget.div(
        spot.mul(d(1).plus(c.slippageRate)).mul(d(1).plus(c.spotFeeRate)),
      );
      sol = sol.plus(bought);
      cash = cash.minus(budget);
      fees = fees.plus(
        bought.mul(spot).mul(d(1).plus(c.slippageRate)).mul(c.spotFeeRate),
      );
    }
    // No reentry on a closing event; one entry at most per UTC date.
    if (
      !signal &&
      !halted &&
      e.entry &&
      day !== lastEntryDay &&
      canEnter(sol, cash, position, mark, c, spot)
    ) {
      const next = addEntry(
        position,
        d(c.dailyMargin),
        d(c.leverage),
        execution.mul(d(1).plus(c.slippageRate)),
        d(c.futuresFeeRate),
      );
      const fee = next.openingFees.minus(position.openingFees);
      cash = cash.minus(fee);
      fees = fees.plus(fee);
      position = next;
      lastEntryDay = day;
    }
    priorEquity = sol.mul(spot).plus(cash).plus(unrealizedPnl(position, mark));
    const unitPrice = priorEquity.div(units);
    peakUnits = Decimal.max(peakUnits, unitPrice);
    const drawdown = peakUnits.minus(unitPrice).div(peakUnits);
    maxDrawdown = Decimal.max(maxDrawdown, drawdown);
    snapshots.push({
      time: e.time,
      sol: sol.toString(),
      equity: priorEquity.toString(),
      benchmarkEquity: benchmark.mul(spot).toString(),
      holdEquity: hold.mul(spot).toString(),
      drawdown: drawdown.toString(),
    });
  }
  return {
    model: "hypothetical-cross-collateral-v1",
    halted,
    capital: capital.toString(),
    fees: fees.toString(),
    funding: funding.toString(),
    realized: realized.toString(),
    cash: cash.toString(),
    sol: sol.toString(),
    additionalSol: sol.minus(benchmark).toString(),
    maxDrawdown: maxDrawdown.toString(),
    timeWeightedReturn: priorEquity.div(units).minus(1).toString(),
    position,
    cycles,
    snapshots,
  };
}
