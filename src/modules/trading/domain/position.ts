import { d, Decimal } from "../../../shared/decimal";
export interface Position {
  quantity: Decimal;
  cost: Decimal;
  margin: Decimal;
  entries: number;
  openingFees: Decimal;
  funding: Decimal;
}
export const emptyPosition = (): Position => ({
  quantity: d(0),
  cost: d(0),
  margin: d(0),
  entries: 0,
  openingFees: d(0),
  funding: d(0),
});
export const averagePrice = (p: Position): Decimal =>
  p.quantity.isZero() ? d(0) : p.cost.div(p.quantity);
export const unrealizedPnl = (p: Position, price: Decimal): Decimal =>
  p.quantity.mul(price).minus(p.cost);
export const grossROI = (p: Position, price: Decimal): Decimal =>
  p.margin.isZero() ? d(0) : unrealizedPnl(p, price).div(p.margin);
export function addEntry(
  p: Position,
  margin: Decimal,
  leverage: Decimal,
  fill: Decimal,
  feeRate: Decimal,
): Position {
  const notional = margin.mul(leverage);
  return {
    ...p,
    quantity: p.quantity.plus(notional.div(fill)),
    cost: p.cost.plus(notional),
    margin: p.margin.plus(margin),
    entries: p.entries + 1,
    openingFees: p.openingFees.plus(notional.mul(feeRate)),
  };
}
