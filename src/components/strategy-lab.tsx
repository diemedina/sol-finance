import { useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpRight,
  ChartNoAxesCombined,
  FlaskConical,
  Layers3,
  Play,
  RotateCcw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import {
  configSchema,
  exampleConfig,
  type StrategyConfig,
} from "../modules/strategy/domain/config";
import {
  type Scenario,
  type SimulationResult,
  type WorkerResponse,
} from "../modules/backtesting/application/simulation";
import { d } from "../shared/decimal";
import { EquityChart } from "./equity-chart";
const money = (value: string) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(Number(value));
const number = (value: string, digits = 4) =>
  new Intl.NumberFormat("es-AR", { maximumFractionDigits: digits }).format(
    Number(value),
  );
const percent = (value: string) =>
  `${number(d(value).mul(100).toString(), 2)}%`;
const scenarios: Record<Scenario, string> = {
  lateral: "Lateral",
  bull: "Alcista",
  bear: "Bajista",
};
const fields: {
  key: keyof StrategyConfig;
  label: string;
  percentage?: boolean;
}[] = [
  { key: "initialCapital", label: "Capital inicial · USDT" },
  { key: "initialSpotPrice", label: "Precio inicial · USD" },
  { key: "monthlyContribution", label: "Aporte mensual · USDT" },
  { key: "dailyMargin", label: "Margen diario · USDT" },
  { key: "leverage", label: "Apalancamiento · ×" },
  { key: "maxEntries", label: "Máximo de entradas" },
  { key: "takeProfitROI", label: "Take Profit · % ROI", percentage: true },
  { key: "stopLossROI", label: "Stop Loss · % ROI", percentage: true },
  {
    key: "collateralAllocation",
    label: "SOL como colateral · %",
    percentage: true,
  },
  {
    key: "maxCollateralUsage",
    label: "Uso máximo del colateral · %",
    percentage: true,
  },
  {
    key: "collateralHaircut",
    label: "Valoración del colateral · %",
    percentage: true,
  },
  { key: "reinvestmentPercentage", label: "Reinversión · %", percentage: true },
  { key: "spotFeeRate", label: "Comisión Spot · %", percentage: true },
  { key: "futuresFeeRate", label: "Comisión futuros · %", percentage: true },
  { key: "slippageRate", label: "Slippage · %", percentage: true },
  {
    key: "maintenanceRate",
    label: "Mantenimiento supuesto · %",
    percentage: true,
  },
];
type FormValues = Record<keyof StrategyConfig, string>;
const toForm = (config: StrategyConfig): FormValues =>
  Object.fromEntries(
    fields.map((f) => [
      f.key,
      config[f.key] === null
        ? ""
        : f.percentage
          ? d(String(config[f.key])).mul(100).toString()
          : String(config[f.key]),
    ]),
  ) as FormValues;
export function StrategyLab() {
  const [form, setForm] = useState(() => toForm(exampleConfig));
  const [scenario, setScenario] = useState<Scenario>("lateral");
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [running, setRunning] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  function execute() {
    setError("");
    setNotice("");
    try {
      const raw = Object.fromEntries(
        fields.map((f) => [
          f.key,
          f.key === "maxEntries"
            ? Number(form[f.key])
            : f.key === "stopLossROI" && form[f.key] === ""
              ? null
              : f.percentage
                ? d(form[f.key]).div(100).toString()
                : form[f.key],
        ]),
      );
      const parsed = configSchema.safeParse(raw);
      if (!parsed.success) {
        setError(
          parsed.error.issues
            .map(
              (issue) =>
                `${fields.find((f) => f.key === issue.path[0])?.label ?? "Configuración"}: revisá el valor.`,
            )
            .join(" "),
        );
        return;
      }
      worker.current?.terminate();
      const nextWorker = new Worker(
        new URL(
          "../modules/backtesting/application/simulation.worker.ts",
          import.meta.url,
        ),
        { type: "module" },
      );
      worker.current = nextWorker;
      setRunning(true);
      nextWorker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        setRunning(false);
        if (event.data.ok) {
          setResult(event.data.result);
          setDirty(false);
        } else setError(event.data.message);
        nextWorker.terminate();
      };
      nextWorker.onerror = () => {
        setRunning(false);
        setError("No se pudo iniciar el motor. Volvé a intentar.");
        nextWorker.terminate();
      };
      nextWorker.postMessage({ config: parsed.data, scenario });
    } catch {
      setError("Revisá los valores numéricos. Usá punto para los decimales.");
    }
  }
  function save() {
    try {
      localStorage.setItem(
        "sol-accumulator-config-v1",
        JSON.stringify({ form, scenario }),
      );
      setNotice("Configuración guardada en este navegador.");
    } catch {
      setError("El navegador no permite guardar la configuración.");
    }
  }
  function restore() {
    try {
      const stored: unknown = JSON.parse(
        localStorage.getItem("sol-accumulator-config-v1") ?? "null",
      );
      if (
        !stored ||
        typeof stored !== "object" ||
        !("form" in stored) ||
        !("scenario" in stored) ||
        typeof stored.form !== "object" ||
        !stored.form
      )
        throw new Error();
      const values = stored.form;
      if (
        !fields.every(
          (f) =>
            f.key in values && typeof Reflect.get(values, f.key) === "string",
        ) ||
        !["lateral", "bull", "bear"].includes(String(stored.scenario))
      )
        throw new Error();
      setForm(values as FormValues);
      setScenario(stored.scenario as Scenario);
      setDirty(true);
      setNotice("Configuración recuperada. Ejecutá una nueva simulación.");
    } catch {
      setError("No hay una configuración válida guardada en este navegador.");
    }
  }
  function download() {
    if (!result) return;
    const blob = new Blob(
      [JSON.stringify({ dataSource: "synthetic", result }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sol-simulacion-sintetica.json";
    link.click();
    URL.revokeObjectURL(url);
  }
  const last = result?.snapshots.at(-1);
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a
          href={import.meta.env.BASE_URL}
          className="brand"
          aria-label="Volver al portfolio"
        >
          <span className="brand-mark">≋</span>
          <span>
            SOL<span className="brand-light"> accumulator</span>
          </span>
        </a>
        <span className="eyebrow sidebar-label">WORKSPACE PERSONAL</span>
        <a className="nav-link active" href="#lab">
          <FlaskConical size={18} /> Laboratorio <span className="nav-dot" />
        </a>
        <a className="nav-link" href="#results">
          <ChartNoAxesCombined size={18} /> Resultados
        </a>
        <a className="nav-link" href="#configuration">
          <Layers3 size={18} /> Estrategia
        </a>
        <div className="sidebar-bottom">
          <ShieldCheck size={21} />
          <strong>Primero, validar.</strong>
          <p>Explorá el comportamiento de tu estrategia antes de operar.</p>
          <span className="mini-badge">MODO SIMULACIÓN</span>
        </div>
        <div className="profile">
          <span className="avatar">P</span>
          <div>
            Portfolio personal<small>Almacenamiento local</small>
          </div>
          <span className="online-dot" />
        </div>
      </aside>
      <main id="lab" tabIndex={-1}>
        <header className="topbar">
          <span>
            Workspace <span className="slash">/</span>{" "}
            <strong>Strategy Lab</strong>
          </span>
          <span className="environment">
            <span className="online-dot" /> Sin conexión al exchange
          </span>
        </header>
        <div className="workspace">
          <div className="heading">
            <div>
              <span className="eyebrow">CONSTRUIR · SIMULAR · COMPARAR</span>
              <h1>
                Tu estrategia, bajo la lupa<span>.</span>
              </h1>
              <p>¿Podés acumular más SOL que comprando y manteniendo?</p>
            </div>
            <span className="version">LAB / 01</span>
          </div>
          <div className="disclaimer">
            <FlaskConical size={18} />
            <span>
              <strong>Laboratorio con datos sintéticos.</strong> 180 días,
              observaciones cada 6 h y funding supuesto de 0,01% por
              observación. No representa resultados históricos ni liquidaciones
              reales de BingX.
            </span>
          </div>
          <section
            className="metrics"
            id="results"
            aria-label="Resultados de la simulación"
          >
            {[
              {
                label: "Patrimonio de la estrategia",
                value: last ? money(last.equity) : "—",
                detail: result
                  ? `${money(result.capital)} aportados`
                  : "Ejecutá tu primera simulación",
                icon: Wallet,
              },
              {
                label: "SOL acumulados",
                value: result ? `${number(result.sol)} SOL` : "—",
                detail: result
                  ? `${number(result.additionalSol)} SOL vs. DCA`
                  : "Incluye reinversión neta",
                icon: Layers3,
              },
              {
                label: "Retorno ajustado por aportes",
                value: result ? percent(result.timeWeightedReturn) : "—",
                detail: "Variación del valor por cuota",
                icon: ArrowUpRight,
              },
              {
                label: "Máximo drawdown",
                value: result ? percent(result.maxDrawdown) : "—",
                detail: "Sobre patrimonio ajustado por aportes",
                icon: ShieldCheck,
              },
            ].map(({ label, value, detail, icon: Icon }) => (
              <article className="metric card" key={label}>
                <div className="metric-label">
                  {label}
                  <Icon size={16} />
                </div>
                <strong>{value}</strong>
                <small>{detail}</small>
              </article>
            ))}
          </section>
          <div className="lab-grid">
            <div className="results-column">
              <section className="card chart-card">
                <div className="section-title">
                  <div>
                    <h2>Evolución del patrimonio</h2>
                    <p>
                      {result
                        ? `${scenarios[result.scenario]} · 01 ene — 29 jun 2026 · USD`
                        : "Compará la estrategia con dos referencias Spot"}
                    </p>
                  </div>
                  <button
                    className="icon-button"
                    onClick={download}
                    disabled={!result || running}
                    aria-label="Descargar resultados"
                  >
                    <ArrowDownToLine size={18} />
                  </button>
                </div>
                <div className="legend">
                  <span>
                    <i className="lime" />
                    DCA + futuros
                  </span>
                  <span>
                    <i className="purple" />
                    DCA mensual
                  </span>
                  <span>
                    <i className="gray" />
                    Hold
                  </span>
                </div>
                {result ? (
                  <EquityChart snapshots={result.snapshots} />
                ) : (
                  <div className="empty-chart">
                    <ChartNoAxesCombined size={38} />
                    <h3>Todo empieza con una hipótesis.</h3>
                    <p>
                      Configurá los parámetros y ejecutá la simulación para ver
                      la comparación.
                    </p>
                    <span>180 DÍAS · 3 ESCENARIOS · SIN DINERO REAL</span>
                  </div>
                )}
                <div className="chart-footer">
                  <span>
                    {result
                      ? `${result.cycles.length} ciclos cerrados · ${result.position.entries} entradas abiertas`
                      : "Sin resultados todavía"}
                  </span>
                  <span>Modelo de riesgo hipotético</span>
                </div>
              </section>
              {dirty && result && (
                <p className="status" role="status">
                  Cambiaste la configuración. Los resultados corresponden a la
                  última ejecución.
                </p>
              )}
              {result?.halted && (
                <p className="error" role="alert">
                  Simulación detenida por incumplimiento del modelo de margen.
                  No equivale a una liquidación verificada de BingX.
                </p>
              )}
              <section className="card comparison">
                <div className="section-title">
                  <div>
                    <h2>La comparación que importa</h2>
                    <p>El mismo punto de partida. Diferentes caminos.</p>
                  </div>
                  <span className="subtle-tag">NETO DE COSTOS</span>
                </div>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Estrategia</th>
                        <th>Patrimonio final</th>
                        <th>Aportes</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>
                          <i className="lime" />
                          DCA + futuros
                        </td>
                        <td>{last ? money(last.equity) : "—"}</td>
                        <td>{result ? money(result.capital) : "—"}</td>
                      </tr>
                      <tr>
                        <td>
                          <i className="purple" />
                          DCA mensual
                        </td>
                        <td>{last ? money(last.benchmarkEquity) : "—"}</td>
                        <td>{result ? money(result.capital) : "—"}</td>
                      </tr>
                      <tr>
                        <td>
                          <i className="gray" />
                          Hold
                        </td>
                        <td>{last ? money(last.holdEquity) : "—"}</td>
                        <td>
                          {result ? money(result.config.initialCapital) : "—"}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="table-note">
                  Hold no recibe aportes mensuales. Usá DCA para comparar el
                  efecto de futuros con el mismo capital aportado.
                </p>
              </section>
              <section className="card cycles">
                <div className="section-title">
                  <div>
                    <h2>Ciclos y costos</h2>
                    <p>Las ganancias brutas no cuentan toda la historia.</p>
                  </div>
                </div>
                <div className="costs">
                  <div>
                    <small>PnL realizado neto</small>
                    <strong>{result ? money(result.realized) : "—"}</strong>
                  </div>
                  <div>
                    <small>Comisiones totales</small>
                    <strong>{result ? money(result.fees) : "—"}</strong>
                  </div>
                  <div>
                    <small>Funding neto pagado</small>
                    <strong>{result ? money(result.funding) : "—"}</strong>
                  </div>
                  <div>
                    <small>Saldo USDT / obligación</small>
                    <strong>{result ? money(result.cash) : "—"}</strong>
                  </div>
                </div>
                {!!result?.cycles.length && (
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Cierre UTC</th>
                          <th>Motivo</th>
                          <th>Entradas</th>
                          <th>PnL neto</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.cycles
                          .slice(-8)
                          .reverse()
                          .map((c) => (
                            <tr key={c.time}>
                              <td>
                                {new Date(c.time).toLocaleDateString("es-AR", {
                                  timeZone: "UTC",
                                })}
                              </td>
                              <td>
                                {c.reason === "take-profit"
                                  ? "Take Profit"
                                  : c.reason === "stop-loss"
                                    ? "Stop Loss"
                                    : "Riesgo"}
                              </td>
                              <td>{c.entries}</td>
                              <td
                                className={
                                  d(c.netPnl).gte(0) ? "positive" : "negative"
                                }
                              >
                                {money(c.netPnl)}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                    <p className="table-note">
                      Últimos 8 ciclos. El archivo descargable incluye el
                      resultado completo.
                    </p>
                  </div>
                )}
              </section>
            </div>
            <section className="card configuration" id="configuration">
              <div className="section-title">
                <div>
                  <span className="eyebrow">TU HIPÓTESIS</span>
                  <h2>Configurar estrategia</h2>
                </div>
                <button
                  className="icon-button"
                  disabled={running}
                  aria-label="Restablecer valores de ejemplo"
                  onClick={() => {
                    setForm(toForm(exampleConfig));
                    setDirty(true);
                    setNotice("Valores de ejemplo restaurados.");
                  }}
                >
                  <RotateCcw size={16} />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  execute();
                }}
              >
                <fieldset disabled={running}>
                  <label className="scenario-label">
                    Escenario sintético
                    <select
                      value={scenario}
                      onChange={(e) => {
                        setScenario(e.target.value as Scenario);
                        setDirty(true);
                      }}
                    >
                      {Object.entries(scenarios).map(([value, label]) => (
                        <option value={value} key={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="fields">
                    {fields.map((f) => (
                      <label key={f.key}>
                        {f.label}
                        <input
                          inputMode="decimal"
                          type="text"
                          value={form[f.key]}
                          onChange={(e) => {
                            setForm({ ...form, [f.key]: e.target.value });
                            setDirty(true);
                          }}
                          placeholder={
                            f.key === "stopLossROI"
                              ? "Vacío = desactivado"
                              : undefined
                          }
                        />
                      </label>
                    ))}
                  </div>
                  <p className="input-help">
                    Porcentajes en unidades: 20 = 20%. Decimales con punto. Stop
                    Loss vacío = desactivado. Horario UTC.
                  </p>
                  <button type="submit" className="primary-button">
                    <Play size={16} fill="currentColor" />
                    {running ? "Simulando…" : "Ejecutar simulación"}
                  </button>
                  <div className="save-actions">
                    <button type="button" onClick={save}>
                      Guardar configuración
                    </button>
                    <button type="button" onClick={restore}>
                      Recuperar
                    </button>
                  </div>
                </fieldset>
              </form>
              {error && (
                <p role="alert" className="error">
                  {error}
                </p>
              )}
              {notice && (
                <p role="status" className="status">
                  {notice}
                </p>
              )}
              <div className="risk-note">
                <ShieldCheck size={16} />
                <p>
                  Haircut, mantenimiento y costos son supuestos configurables.
                  La exposición Long y el colateral SOL pueden caer al mismo
                  tiempo.
                </p>
              </div>
            </section>
          </div>
          <footer className="page-footer">
            <span>
              SOL Accumulator <span> / </span> Construido para decidir con
              evidencia.
            </span>
            <a
              href="https://www.tradingview.com/"
              target="_blank"
              rel="noreferrer"
            >
              Gráficos con Lightweight Charts™ de TradingView
            </a>
          </footer>
        </div>
      </main>
    </div>
  );
}
