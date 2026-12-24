import { useEffect, useId, useState } from "react";
import { ArrowUpRight, ChartNoAxesCombined } from "lucide-react";
import styles from "./portfolio-charts.module.css";
import {
  historySchema,
  type PricePoint,
} from "../modules/market/domain/market";
const money = (n: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(n);
const date = (time: number) =>
  new Intl.DateTimeFormat("es-AR", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(time);
export function PortfolioCharts({
  capital,
  current,
  quote,
}: {
  capital: number;
  current: number | null;
  quote: { price: number; updatedAt: string } | null;
}) {
  const [points, setPoints] = useState<PricePoint[]>([]);
  const [days, setDays] = useState(30);
  const [active, setActive] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const gradient = useId();
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/history", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((data) => {
        setPoints(historySchema.parse(data));
        setError(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [retry]);
  const livePoint = quote
    ? { price: quote.price, time: Date.parse(quote.updatedAt) }
    : null;
  const visible = livePoint
    ? [...points.slice(-(days - 1)), livePoint]
    : points.slice(-days);
  const prices = visible.map((p) => p.price);
  const low = Math.min(...prices),
    high = Math.max(...prices);
  const padding = (high - low) * 0.18 || high * 0.02 || 1;
  const min = low - padding,
    max = high + padding;
  const x = (index: number) =>
    56 + (index / Math.max(1, visible.length - 1)) * 704;
  const y = (price: number) => 24 + ((max - price) / (max - min)) * 174;
  const line = visible
    .map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.price)}`)
    .join(" ");
  const selected = visible[active ?? visible.length - 1];
  const isLatest =
    !!livePoint && (active === null || active === visible.length - 1);
  const selectedLabel = selected
    ? isLatest
      ? "Última cotización"
      : `${date(selected.time)} · Cierre`
    : "Cargando historial";
  const change = visible.length
    ? (visible[visible.length - 1]!.price / visible[0]!.price - 1) * 100
    : 0;
  const bars = [
    { name: "Capital invertido", value: capital, color: "#929ba9" },
    { name: "Valor actual", value: current, color: "#b8f5a2" },
  ];
  const ceiling = Math.max(...bars.map((b) => b.value ?? 0), 1);
  return (
    <section className={styles.grid} aria-label="Gráficos del portfolio">
      <article className={styles.chart}>
        <div className={styles.heading}>
          <div>
            <p>MERCADO</p>
            <h3>
              Evolución de SOL <ArrowUpRight size={16} />
            </h3>
          </div>
          <div className={styles.periods} aria-label="Período del gráfico">
            {[7, 30, 90, 365].map((n) => (
              <button
                key={n}
                aria-pressed={days === n}
                onClick={() => {
                  setDays(n);
                  setActive(null);
                }}
              >
                {n === 365 ? "1A" : `${n}D`}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.readout}>
          <strong>{selected ? money(selected.price) : "—"}</strong>
          <span>{selectedLabel}</span>
          <small className={change < 0 ? styles.negative : styles.positive}>
            {visible.length
              ? `${change >= 0 ? "+" : ""}${change.toFixed(2)}% en el período`
              : ""}
          </small>
        </div>
        {error ? (
          <div className={styles.empty}>
            <ChartNoAxesCombined size={25} />
            <p>No pudimos cargar el historial.</p>
            <button
              onClick={() => {
                setError(false);
                setRetry((n) => n + 1);
              }}
            >
              Reintentar
            </button>
          </div>
        ) : visible.length > 1 ? (
          <>
            <svg
              className={styles.plot}
              viewBox="0 0 780 235"
              role="img"
              aria-label={`Evolución de SOL con cierres diarios y última cotización durante ${days === 365 ? "un año" : `${days} días`}. Mínimo ${money(low)}, máximo ${money(high)}.`}
              onPointerLeave={() => setActive(null)}
              onPointerMove={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                const position =
                  ((event.clientX - rect.left) / rect.width) * 780;
                setActive(
                  Math.max(
                    0,
                    Math.min(
                      visible.length - 1,
                      Math.round(
                        ((position - 56) / 704) * (visible.length - 1),
                      ),
                    ),
                  ),
                );
              }}
            >
              <defs>
                <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#b8f5a2" stopOpacity=".17" />
                  <stop offset="100%" stopColor="#b8f5a2" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0, 0.5, 1].map((f) => (
                <g key={f}>
                  <line
                    x1="56"
                    x2="760"
                    y1={24 + 174 * f}
                    y2={24 + 174 * f}
                    stroke="#272b30"
                    strokeDasharray="3 5"
                  />
                  <text x="0" y={28 + 174 * f} fill="#7e8490" fontSize="11">
                    {(max - (max - min) * f).toFixed(0)}
                  </text>
                </g>
              ))}
              <path
                d={`${line} L760,198 L56,198 Z`}
                fill={`url(#${gradient})`}
              />
              <path
                d={line}
                fill="none"
                stroke="#b8f5a2"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              {selected && (
                <g>
                  <line
                    x1={x(active ?? visible.length - 1)}
                    x2={x(active ?? visible.length - 1)}
                    y1="24"
                    y2="198"
                    stroke="#73816d"
                    strokeDasharray="3 4"
                  />
                  <circle
                    cx={x(active ?? visible.length - 1)}
                    cy={y(selected.price)}
                    r="4"
                    fill="#c3f5ad"
                    stroke="#141a17"
                    strokeWidth="3"
                  />
                </g>
              )}
              {[0, 0.5, 1].map((f) => {
                const i = Math.round((visible.length - 1) * f);
                return (
                  <text
                    key={f}
                    x={x(i)}
                    y="227"
                    textAnchor={f === 0 ? "start" : f === 1 ? "end" : "middle"}
                    fill="#7e8490"
                    fontSize="11"
                  >
                    {date(visible[i]!.time)}
                  </text>
                );
              })}
            </svg>
            <input
              className={styles.slider}
              type="range"
              min="0"
              max={visible.length - 1}
              value={active ?? visible.length - 1}
              onChange={(event) => setActive(Number(event.target.value))}
              aria-label="Explorar precio por día"
              aria-valuetext={
                selected ? `${selectedLabel}: ${money(selected.price)}` : ""
              }
            />
          </>
        ) : (
          <div className={styles.empty}>
            <ChartNoAxesCombined size={25} />
            <p>Consultando precios históricos…</p>
          </div>
        )}
        <p className={styles.note}>
          Cierres diarios + última cotización · Binance · USDT ≈ USD
        </p>
      </article>
      <article className={styles.comparison}>
        <div className={styles.heading}>
          <div>
            <p>TU POSICIÓN</p>
            <h3>Una mirada comparativa</h3>
          </div>
        </div>
        <div className={styles.bars}>
          {bars.map((bar) => (
            <div key={bar.name}>
              <div className={styles.barLabel}>
                <span>{bar.name}</span>
                <strong>{bar.value === null ? "—" : money(bar.value)}</strong>
              </div>
              <div className={styles.track}>
                <div
                  style={{
                    width: `${((bar.value ?? 0) / ceiling) * 100}%`,
                    background: bar.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
        <p className={styles.note}>
          Comparación del capital aportado con el valor actual de tus SOL.
        </p>
      </article>
    </section>
  );
}
