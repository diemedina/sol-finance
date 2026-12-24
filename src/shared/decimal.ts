import { Decimal } from "decimal.js";
Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_EVEN });
export { Decimal };
export const d = (value: Decimal.Value): Decimal => new Decimal(value);
