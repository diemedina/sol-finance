import { useEffect, useRef } from "react";
import {
  createChart,
  LineSeries,
  ColorType,
  type UTCTimestamp,
} from "lightweight-charts";
import type { SimulationResult } from "../modules/backtesting/application/simulation";
export function EquityChart({
  snapshots,
}: {
  snapshots: SimulationResult["snapshots"];
}) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!container.current) return;
    const chart = createChart(container.current, {
      autoSize: true,
      height: 320,
      layout: {
        background: { type: ColorType.Solid, color: "#111916" },
        textColor: "#87968d",
        attributionLogo: true,
      },
      grid: {
        vertLines: { color: "#1d2923" },
        horzLines: { color: "#1d2923" },
      },
      rightPriceScale: { borderColor: "#2a372f" },
      timeScale: { borderColor: "#2a372f" },
      localization: { locale: "es-AR" },
    });
    for (const [key, color] of [
      ["equity", "#bbf568"],
      ["benchmarkEquity", "#97a5ef"],
      ["holdEquity", "#71857b"],
    ] as const) {
      const series = chart.addSeries(LineSeries, {
        color,
        lineWidth: key === "equity" ? 3 : 2,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      series.setData(
        snapshots.map((s) => ({
          time: (s.time / 1000) as UTCTimestamp,
          value: Number(s[key]),
        })),
      );
    }
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [snapshots]);
  return (
    <div
      ref={container}
      className="chart"
      aria-label="Gráfico interactivo de patrimonio: estrategia, DCA y Hold"
      role="img"
    />
  );
}
