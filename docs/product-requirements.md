# Requisitos recuperados de Trading SOL

Fuente: chat de Codex `01a2a47a-0838-75f0-9bf8-13c735f6088a`, compartido explícitamente por el usuario. Se revisaron sus dos páginas de mensajes para reconstruir las decisiones, priorizando las correcciones más recientes.

La conversación ChatGPT `6b2c3188-1b50-83b5-bdf1-ef6aa10f240b` solo contiene «Con el diseño planificado, armemos la app en astro utilizando las buenas practicas»; no adjunta el diseño.

## Producto acordado

- Uso personal, web adaptable a móvil, para Argentina, con importes en dólares aproximando 1 USDT a 1 USD.
- Únicamente SOL/USDT. Se editan los totales de capital aportado y cantidad actual de SOL; no se registran compras ni ventas individuales.
- Persistencia en este navegador. No mostrar saldo disponible en USDT.
- Precio actual mediante API pública, sin claves, y máximo obtenido del historial de Binance, identificado por proveedor.
- Valor actual = SOL × precio actual; escenario al máximo = SOL × máximo en Binance.
- Diferencia en importe y porcentaje frente al capital aportado. No representa patrimonio total cuando hay saldos de ventas fuera de SOL.

## Diseño aprobado y correcciones acumuladas

- Estética sobria, profesional, minimalista y tecnológica; oscura con fondo azul, gradiente sutil unificado y acento verde suave.
- Poppins, originalmente solicitada de Google Fonts; se usa la misma familia distribuida localmente mediante Fontsource.
- Logo de Solana en la tarjeta de mercado.
- Cuatro tarjetas compactas: Valor actual, Al máximo histórico, SOL acumulados y Capital invertido. Importes principales en blanco; formato `$ 1.000,00 USD` sin repetir moneda.
- Botones de edición dentro de SOL acumulados y Capital invertido, enfocando el campo correspondiente.
- Sin encabezado de marca, eslogan introductorio, flecha en la tarjeta del máximo ni notificación de guardado exitoso.
- Gráfico de SOL con 7/30/90 días y un año; cierres diarios distinguidos de la cotización actual. La cotización final coincide con la tarjeta de mercado.
- Comparación con solo Capital invertido y Valor actual; se retiró la barra de valor al máximo.
- Indicador del camino al máximo como referencia, sin promesa de precio.

## Alcance de la migración

El laboratorio ya estaba implementado y documentado en esta carpeta; se conserva en `/laboratorio`, aunque el diseño del portfolio es el alcance principal de este chat. Su motor, reglas y fixtures no se modifican.

Se usan páginas y layout de Astro, React para las interacciones existentes y un adaptador Node para las API de cotización. No se incorpora autenticación, base de datos, pagos, ejecución de órdenes ni funcionalidades adicionales no acordadas.

## Incertidumbres y límites

No hay requisitos pendientes que bloqueen la migración local tras recuperar el segundo chat. No se define todavía un destino de despliegue para Astro; los ADR anteriores describen una decisión histórica sobre Next.js. Tampoco se define una migración de datos entre navegadores u orígenes.

La referencia visual adjunta al chat anterior puede no estar disponible de forma permanente en su ruta temporal. Se conservan los estilos ya implementados en el repositorio y las correcciones textuales verificadas del chat, sin inventar un diseño alternativo.
