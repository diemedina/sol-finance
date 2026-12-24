import { useCallback, useEffect, useState } from "react";
import { marketSchema, type Market } from "../../market/domain/market";
import {
  HOLDINGS_KEY,
  holdingsSchema,
  type Holdings,
} from "../domain/holdings";

export function usePortfolio() {
  const [holdings, setHoldings] = useState<Holdings>({ capital: 0, sol: 0 });
  const [market, setMarket] = useState<Market | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [storageError, setStorageError] = useState("");
  useEffect(() => {
    try {
      const raw = localStorage.getItem(HOLDINGS_KEY);
      if (raw !== null) setHoldings(holdingsSchema.parse(JSON.parse(raw)));
    } catch {
      setStorageError("No pudimos recuperar tus datos guardados.");
    }
  }, []);
  const refresh = useCallback(async (signal?: AbortSignal) => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/market", { signal: signal ?? null });
      if (!response.ok) throw new Error();
      const data = marketSchema.parse(await response.json());
      if (!signal?.aborted) setMarket(data);
    } catch {
      if (!signal?.aborted)
        setError("No pudimos actualizar la cotización. Intentá nuevamente.");
    } finally {
      if (!signal?.aborted) setBusy(false);
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    const timer = setInterval(() => void refresh(controller.signal), 60000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [refresh]);
  function saveHoldings(value: Holdings) {
    const next = holdingsSchema.parse(value);
    try {
      localStorage.setItem(HOLDINGS_KEY, JSON.stringify(next));
      setStorageError("");
    } catch {
      setStorageError(
        "Los cambios se muestran, pero este navegador no permitió guardarlos.",
      );
    }
    setHoldings(next);
  }
  return { holdings, market, busy, error, storageError, refresh, saveHoldings };
}
