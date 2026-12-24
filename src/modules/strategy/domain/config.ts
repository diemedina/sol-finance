import { z } from "zod";
import { d } from "../../../shared/decimal";
const amount = z.string().refine((v) => {
  try {
    return d(v).isFinite() && d(v).gte(0);
  } catch {
    return false;
  }
}, "Expected a nonnegative decimal string");
const positive = amount.refine((v) => d(v).gt(0), "Must be positive");
const fraction = amount.refine((v) => d(v).lte(1), "Must be between 0 and 1");
export const configSchema = z
  .object({
    initialCapital: positive,
    initialSpotPrice: positive,
    monthlyContribution: amount,
    dailyMargin: positive,
    leverage: positive.refine((v) => d(v).gte(1)),
    takeProfitROI: positive,
    stopLossROI: positive.nullable(),
    maxEntries: z.number().int().positive(),
    maxCollateralUsage: fraction,
    collateralHaircut: fraction,
    collateralAllocation: fraction,
    reinvestmentPercentage: fraction,
    spotFeeRate: fraction,
    futuresFeeRate: fraction,
    slippageRate: fraction.refine((v) => d(v).lt(1)),
    maintenanceRate: fraction,
  })
  .strict();
export type StrategyConfig = z.infer<typeof configSchema>;
export const exampleConfig: StrategyConfig = {
  initialCapital: "10000",
  initialSpotPrice: "58",
  monthlyContribution: "0",
  dailyMargin: "500",
  leverage: "5",
  takeProfitROI: "0.20",
  stopLossROI: "0.40",
  maxEntries: 5,
  maxCollateralUsage: "0.30",
  collateralHaircut: "0.95",
  collateralAllocation: "0.50",
  reinvestmentPercentage: "1",
  spotFeeRate: "0.001",
  futuresFeeRate: "0.0005",
  slippageRate: "0.0002",
  maintenanceRate: "0.01",
};
