# ADR 0001 — Dominio primero y simulación explícita

Estado: aceptado para la base inicial.

Se adopta monolito modular con dominio TypeScript, Decimal.js y Zod en la frontera de configuración. Los módulos strategy/trading/risk/backtesting se invocan como funciones puras. Portfolio se expresa inicialmente como balances locales de la simulación; se extraerá cuando exista un segundo caso de uso. No crear repositorios, factories ni inyección de dependencias sin un adaptador concreto.

Se posponen Next.js, Prisma, PostgreSQL, UI y conexiones privadas porque la prioridad expresa es validar reglas y matemáticas. La ausencia de datos verificados impide afirmar liquidaciones de BingX: se implementa un modelo hipotético identificado en los resultados. No se fabrica un precio exacto de liquidación.

Se usa una secuencia de eventos observados en lugar de inferir un camino desde OHLC. Ventaja: determinismo y orden verificable. Costo: hace falta un adaptador con políticas explícitas para usar velas y medir incertidumbre intravela. Los fixtures sintéticos verifican contabilidad, no rentabilidad.

Decimales en strings a través de las fronteras; no usar number para dinero. Timestamps, contadores y límites de entradas sí son enteros. El resultado interno contiene Decimal en posición; una futura API necesitará DTOs explícitos y versionados.
