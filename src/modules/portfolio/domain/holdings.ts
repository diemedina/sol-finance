import { z } from "zod";

// Keep the existing storage contract so migrating does not erase local holdings.
export const HOLDINGS_KEY = "sol-portfolio-v1";
export const holdingsSchema = z.object({
  capital: z.number().nonnegative(),
  sol: z.number().nonnegative(),
});
export type Holdings = z.infer<typeof holdingsSchema>;
