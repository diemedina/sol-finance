import { useState, type SubmitEvent } from "react";
import {
  ArrowRight,
  RefreshCw,
  Pencil,
  Wallet,
  X,
  Check,
  Layers,
  TrendingUp,
} from "lucide-react";
import styles from "./portfolio.module.css";
import { Modal } from "./modal";
import { usePortfolio } from "../modules/portfolio/application/use-portfolio";
import { PortfolioCharts } from "./portfolio-charts";

const money = (n: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(n);
const amount = (n: number) =>
  `$ ${new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)}`;
const quantity = (n: number) =>
  new Intl.NumberFormat("es-AR", { maximumFractionDigits: 8 }).format(n);
export function Portfolio() {
  const { holdings, market, busy, error, storageError, refresh, saveHoldings } =
    usePortfolio();
  const [editing, setEditing] = useState(false);
  const [editField, setEditField] = useState<"sol" | "capital">("sol");
  function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next = {
      capital: Number(data.get("capital")),
      sol: Number(data.get("sol")),
    };
    if (![next.capital, next.sol].every((n) => Number.isFinite(n) && n >= 0))
      return;
    saveHoldings(next);
    setEditing(false);
  }
  const current = market ? holdings.sol * market.price : null;
  const projected = market ? holdings.sol * market.ath : null;
  const difference = current === null ? null : current - holdings.capital;
  const progress = market
    ? Math.min(100, (market.price / market.ath) * 100)
    : 0;
  return (
    <div className={styles.shell}>
      <main id="portfolio" tabIndex={-1} className={styles.main}>
        <h1 className="sr-only">Mi portfolio de SOL</h1>
        <div className={styles.market}>
          <span className={styles.coin}>
            <img
              src={`${import.meta.env.BASE_URL}solana.svg`}
              alt="Logo de Solana"
              width={24}
              height={20}
            />
          </span>
          <div>
            <strong>Solana</strong>
            <p>Precio de mercado</p>
          </div>
          <div className={styles.quote}>
            <strong>
              {market ? amount(market.price) : "—"} <small>USD</small>
            </strong>
            <span
              className={`${styles.changePill} ${market ? (market.change < 0 ? styles.changeNegative : styles.changePositive) : styles.changePending}`}
              aria-label={
                market
                  ? `Variación del precio: ${market.change.toFixed(2)}%`
                  : undefined
              }
            >
              {market
                ? `${market.change > 0 ? "+" : ""}${market.change.toFixed(2)}%`
                : "Consultando…"}
            </span>
          </div>
          <button
            className={styles.refresh}
            onClick={() => void refresh()}
            disabled={busy}
            aria-label="Actualizar cotización"
          >
            <RefreshCw size={17} className={busy ? styles.spin : ""} />
          </button>
        </div>
        {error && (
          <p role="alert" className={styles.notice}>
            {error}
            {market && " Se conserva la última cotización recibida."}
          </p>
        )}
        {storageError && (
          <p role="alert" className={styles.notice}>
            {storageError}
          </p>
        )}
        <section className={styles.overview} aria-label="Resumen del portfolio">
          <article className={styles.hero}>
            <div className={styles.cardLabel}>
              <span>
                <Wallet size={16} /> VALOR ACTUAL
              </span>
              <span className={styles.tag}>MI PORTFOLIO</span>
            </div>
            <h2>
              {current === null ? "—" : amount(current)}
              <small>USD</small>
            </h2>
            <div className={styles.heroBottom}>
              <span>Diferencia vs. capital invertido</span>
              <strong
                className={
                  difference !== null && difference < 0
                    ? styles.down
                    : styles.up
                }
              >
                {difference === null
                  ? "—"
                  : `${difference >= 0 ? "+" : "−"}${money(Math.abs(difference))}`}{" "}
                {difference !== null && holdings.capital > 0 && (
                  <small>
                    ({difference >= 0 ? "+" : ""}
                    {((difference / holdings.capital) * 100).toFixed(2)}%)
                  </small>
                )}
              </strong>
            </div>
          </article>
          <article className={styles.projected}>
            <div className={styles.cardLabel}>
              <span>
                <TrendingUp size={16} /> AL MÁXIMO HISTÓRICO
              </span>
            </div>
            <h2>
              {projected === null ? "—" : amount(projected)}
              <small>USD</small>
            </h2>
            <div className={styles.projectionBottom}>
              <span>Precio de referencia</span>
              <strong>
                {market ? money(market.ath) : "—"} <small>/ SOL</small>
              </strong>
            </div>
          </article>
        </section>
        <section className={styles.details} aria-label="Detalle de la tenencia">
          <article>
            <span className={styles.detailIcon}>
              <Layers size={19} />
            </span>
            <div>
              <p>SOL acumulados</p>
              <strong>
                {quantity(holdings.sol)} <small>SOL</small>
              </strong>
            </div>
            <button
              className={styles.cardEdit}
              aria-label="Editar SOL acumulados"
              onClick={() => {
                setEditField("sol");
                setEditing(true);
              }}
            >
              <Pencil size={15} />
            </button>
          </article>
          <article>
            <span className={styles.detailIcon}>
              <Wallet size={19} />
            </span>
            <div>
              <p>Capital invertido</p>
              <strong>
                {amount(holdings.capital)} <small>USD</small>
              </strong>
            </div>
            <button
              className={styles.cardEdit}
              aria-label="Editar capital invertido"
              onClick={() => {
                setEditField("capital");
                setEditing(true);
              }}
            >
              <Pencil size={15} />
            </button>
          </article>
        </section>
        <PortfolioCharts
          capital={holdings.capital}
          current={current}
          quote={market}
        />
        <section className={styles.distance}>
          <div className={styles.distanceHeading}>
            <div>
              <p className={styles.eyebrow}>PERSPECTIVA</p>
              <h3>El camino al máximo histórico</h3>
            </div>
            <span>
              {market ? `${progress.toFixed(1)}%` : "—"}
              <small>del máximo</small>
            </span>
          </div>
          <div className={styles.track}>
            <div style={{ width: `${progress}%` }} />
          </div>
          <div className={styles.trackLabels}>
            <span>
              Precio actual{" "}
              <strong>{market ? money(market.price) : "—"}</strong>
            </span>
            <span>
              Máximo en Binance{" "}
              <strong>{market ? money(market.ath) : "—"}</strong>
            </span>
          </div>
          <p className={styles.reference}>
            El máximo histórico es una referencia, no una predicción de precio.
          </p>
        </section>
        {holdings.sol === 0 && (
          <button className={styles.empty} onClick={() => setEditing(true)}>
            <span>
              Tu próximo paso{" "}
              <strong>Cargá tus SOL y empezá a seguir tu portfolio.</strong>
            </span>
            <ArrowRight size={20} />
          </button>
        )}
        <footer className={styles.footer}>
          <span>
            <span className={styles.dot} /> Binance · SOL/USDT{" "}
            <span className={styles.update}>
              {market
                ? `Actualizado ${new Date(market.updatedAt).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Argentina/Buenos_Aires" })}${error ? " · Sin conexión" : ""}`
                : "Esperando cotización"}
            </span>
          </span>
          <span>USD ≈ USDT · Datos guardados en este navegador</span>
        </footer>
        <p className={styles.footnote}>
          La diferencia compara únicamente el valor de tus SOL con el capital
          aportado. No incluye saldos de ventas en USDT.
        </p>
      </main>
      {editing && (
        <Modal
          className={styles.modal!}
          labelledBy="edit-title"
          initialFocus={`input[name="${editField}"]`}
          onClose={() => setEditing(false)}
        >
          <button
            aria-label="Cerrar"
            className={styles.close}
            onClick={() => setEditing(false)}
          >
            <X size={20} />
          </button>
          <p className={styles.eyebrow}>TU POSICIÓN</p>
          <h2 id="edit-title">Actualizar portfolio</h2>
          <p>Ingresá tus totales actuales. Podés cambiarlos cuando quieras.</p>
          <form onSubmit={save}>
            <label>
              Capital invertido (USD)
              <input
                name="capital"
                type="number"
                min="0"
                step="any"
                required
                defaultValue={holdings.capital}
              />
            </label>
            <label>
              Cantidad de SOL
              <input
                name="sol"
                type="number"
                min="0"
                step="any"
                required
                defaultValue={holdings.sol}
              />
            </label>
            <button className={styles.submit} type="submit">
              Guardar cambios <Check size={17} />
            </button>
            <button
              type="button"
              className={styles.cancel}
              onClick={() => setEditing(false)}
            >
              Cancelar
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
