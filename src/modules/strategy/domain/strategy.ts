import type { StrategyConfig } from "./config";
import { d, type Decimal } from "../../../shared/decimal";
import { grossROI, type Position } from "../../trading/domain/position";
export function exitSignal(
  p: Position,
  mark: Decimal,
  c: StrategyConfig,
): "take-profit" | "stop-loss" | null {
  if (!p.entries) return null;
  const roi = grossROI(p, mark);
  if (c.stopLossROI !== null && roi.lte(d(c.stopLossROI).neg()))
    return "stop-loss";
  return roi.gte(c.takeProfitROI) ? "take-profit" : null;
}
