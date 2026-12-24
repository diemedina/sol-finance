import { z } from "zod";

export const marketSchema = z
  .object({
    price: z.number().positive(),
    ath: z.number().positive(),
    change: z.number(),
    updatedAt: z.iso.datetime(),
  })
  .refine((market) => market.ath >= market.price);
export type Market = z.infer<typeof marketSchema>;

export const historySchema = z
  .array(
    z.object({
      time: z.number().int().nonnegative(),
      price: z.number().positive(),
    }),
  )
  .min(2)
  .refine((points) =>
    points.every(
      (point, index) => index === 0 || point.time > points[index - 1]!.time,
    ),
  );
export type PricePoint = z.infer<typeof historySchema>[number];
