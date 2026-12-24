import { d, Decimal } from "../../../shared/decimal";
import type { StrategyConfig } from "../../strategy/domain/config";
import { unrealizedPnl, type Position } from "../../trading/domain/position";
export function riskSnapshot(
  sol: Decimal,
  cash: Decimal,
  p: Position,
  mark: Decimal,
  c: StrategyConfig,
  spot: Decimal = mark,
) {
  const collateral = sol
    .mul(c.collateralAllocation)
    .mul(spot)
    .mul(c.collateralHaircut);
  const equity = collateral.plus(cash).plus(unrealizedPnl(p, mark));
  const maintenance = p.quantity.mul(mark).mul(c.maintenanceRate);
  return {
    collateral,
    equity,
    maintenance,
    available: equity.minus(p.margin),
    breached: p.entries > 0 && equity.lte(maintenance),
  };
}
export function canEnter(
  sol: Decimal,
  cash: Decimal,
  p: Position,
  mark: Decimal,
  c: StrategyConfig,
  spot: Decimal = mark,
): boolean {
  const risk = riskSnapshot(sol, cash, p, mark, c, spot);
  const margin = d(c.dailyMargin);
  const fee = margin.mul(c.leverage).mul(c.futuresFeeRate);
  return (
    !risk.breached &&
    p.entries < c.maxEntries &&
    risk.available.gte(margin.plus(fee)) &&
    p.margin
      .plus(margin)
      .lte(Decimal.max(0, risk.equity).mul(c.maxCollateralUsage))
  );
}
