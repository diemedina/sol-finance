# Modelo financiero y contrato de simulación

## Hechos y fuentes

Consulta: 23 de diciembre de 2026. BingX distingue PnL no realizado de costos de trading/funding y advierte que el ROI depende del margen mostrado:
https://bingx.com/support/articles/20034446449049

Multiactivos usa ratios de valoración del colateral y liquidación en el activo cotizado:
https://bingxservice.zendesk.com/hc/en-001/articles/11263344675215-Multi-Assets-Mode-FAQs

Estas fuentes no validan SOL como colateral disponible para esta cuenta, el haircut de 95%, tramos de riesgo ni el cálculo de liquidación. Verificarlos con documentación vigente y datos de la cuenta antes de implementar un adaptador BingX. El ROI interno usa margen comprometido acumulado y puede diferir del mostrado por BingX en cross.

## Fórmulas (contrato lineal hipotético)

Para cada entrada: notional N = margen × leverage; cantidad q = N / fill. Promedio = suma(N) / suma(q). No promediar precios aritméticamente.

PnL bruto = q × mark − suma(N). ROI bruto = PnL / suma(margen). TP = (suma(N) + ROI_objetivo × margen) / q. Con una entrada y 5x, 20% ROI equivale a +4% antes de costos.

Compra spot: SOL = presupuesto / [precio × (1 + slippage) × (1 + fee_spot)]. Comisión se paga en USDT. Compra Long: fill = execution × (1 + slippage). Cierre: fill = execution × (1 − slippage). Fee futuros = notional ejecutado × tasa. Funding = q_preexistente × mark × tasa firmada: positivo se paga; negativo se cobra.

Resultado neto del ciclo = PnL ejecutado − fees apertura − fee cierre − funding del ciclo. Reinversión = mínimo(cash positivo, neto positivo × porcentaje). No se reinvierte PnL bruto.

Patrimonio = SOL × spot + cash + PnL(mark). El margen es una restricción, no un gasto ni un segundo activo. Las fees de apertura y funding se descuentan al ocurrir, nunca de nuevo al cerrar. El ROI de TP/SL es bruto; 20% no garantiza 100 USDT netos por entrada.

## Modelo de riesgo hipotético

Colateral = SOL × asignación × spot × haircut. El adaptador deberá aportar un precio de colateral fiel al índice que use el exchange. Equity de margen = colateral + cash + PnL(mark). Disponible = equity − margen comprometido. Mantenimiento = q × mark × tasa fija.

Una entrada requiere disponible >= margen nuevo + fee, cantidad de entradas bajo el límite y margen total <= equity positiva × utilización máxima. Incumplimiento: equity <= mantenimiento; se cierra y detiene el motor. No es una fórmula oficial de liquidación. No incluye tramos, liquidación parcial, penalizaciones, buffers ni conversión de activos. La reserva no se cuenta como colateral, aunque sí como patrimonio. Cash negativo representa una obligación pendiente, no capital gratuito.

## Tiempo y orden de eventos

Eventos con timestamps Unix en milisegundos estrictamente crecientes y precios finitos positivos. Cada evento trae spot, mark y execution separados. El llamador define cuándo corresponde aporte, entrada y funding. UTC se usa para limitar una entrada por día y un aporte por mes; no es aún un calendario de exchange.

Orden: funding de posición anterior → aporte mensual marcado → prueba de riesgo → SL → TP → cierre/reinversión o nueva entrada → snapshot. Nunca reabrir en el mismo evento que un cierre. No se lee el próximo evento. Funding del instante de apertura no afecta la posición nueva. Las señales se ejecutan al precio de ejecución observado, no a un nivel de TP inventado entre observaciones. No hay cierre obligatorio al final: las posiciones abiertas conservan su PnL no realizado.

No pasar cierres de velas como si fueran una trayectoria intradiaria completa. Una futura integración OHLC debe definir ambigüedad TP/SL, gaps, mark, precio ejecutable y liquidación intravela. Los eventos actuales no prueban qué pasó entre observaciones.

## Rendimiento y benchmarks

Hold: compra inicial con los mismos costos, sin aportes. DCA: compra inicial y los mismos aportes/instantes/costos spot que la estrategia. Comparación justa de futuros frente a DCA, no frente a Hold con diferente capital aportado.

SOL adicionales = SOL estrategia − SOL DCA: no incluye cash pendiente ni presume cerrar futuros. Patrimonio sí incorpora obligaciones y PnL abierto. Retorno ajustado por aportes: emitir cuotas al valor inmediatamente anterior a cada depósito; retorno = valor final por cuota / valor inicial por cuota − 1. Drawdown sobre valor por cuota; no se oculta con depósitos. No se anualiza una muestra pequeña.
