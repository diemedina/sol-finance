# ADR 0004 — Migración de Solfolio a Astro

Estado: implementado por pedido explícito del usuario. Fecha: 2026-12-23.

## Decisión

Reemplazar los puntos de entrada de Next.js por páginas `.astro`, layout compartido y endpoints `APIRoute`. Esta decisión reemplaza la elección de framework de ADR 0002 y 0003; sus restricciones financieras, ausencia de credenciales y separación de dominio siguen vigentes.

Se prerenderizan `/` y `/laboratorio`; ambas hidratan su componente React con `client:load`. El portfolio depende de estado local compartido entre tarjetas, editor y gráficos; mantener esa isla conserva el comportamiento existente sin crear varios propietarios del mismo estado. Astro entrega HTML inicial y metadatos incluso antes de hidratar. Los efectos consultan datos y almacenamiento solamente en el navegador. El motor y los módulos financieros se mantienen intactos.

Se elige `@astrojs/node` en modo standalone para ejecutar y validar el build local de punta a punta. Las dos API públicas tienen `prerender = false`, timeout, validación estructural, caché explícita para respuestas válidas y `no-store` para errores. No se preservan las opciones `fetch.next.revalidate` de Next.js. La API conserva las rutas previas para no modificar el contrato de la interfaz.

El adaptador Binance contiene la lógica de obtención y conversión. Los esquemas del mercado y la tenencia validan fronteras externas. El hook de portfolio coordina cotización, guardado y errores, separado del marcado visual. Se conserva el contrato de almacenamiento previo.

Poppins se sirve localmente para eliminar la dependencia de Google durante build y navegación. El editor usa un diálogo HTML nativo con foco inicial, contención del foco, Escape y retorno al control que lo abrió. Se incorpora título accesible oculto, enlace para saltar al contenido y respeto a movimiento reducido, sin agregar encabezados visibles rechazados por el usuario.

## Validación

El verificador de Astro cubre `.astro`, TS y TSX; ESLint y Prettier cubren la estructura nueva. Vitest conserva las pruebas del motor e incorpora validación del adaptador/API. Playwright verifica el build de producción en un puerto aislado: portfolio, persistencia, edición y foco, errores y recuperación, gráficos y worker sintético, exportación y vista móvil.

La última versión del verificador falló en el entorno con exports indefinidos de `@astrojs/astro2tsx`. Se fija temporalmente `@astrojs/check` 0.9.9 y `@astrojs/language-server` 2.16.7. No se alteran archivos internos de paquetes ni se omite la comprobación de Astro. El override de YAML mantiene corregida la dependencia transitiva del verificador.

## Consecuencias y límites

- Es necesario un proceso Node para servir las API; el resultado completo no funciona como hosting puramente estático.
- No se despliega ni se selecciona un proveedor nuevo. No se promete compatibilidad de este adaptador con el despliegue Vercel anterior.
- Los datos locales permanecen bajo el mismo origen. Un puerto o dominio distinto usa otro almacenamiento.
- La dependencia de Binance sigue existiendo; los fallos muestran estado explícito y no usan datos de ejemplo.
- La auditoría reporta cinco avisos transitivos en la cadena SVG de Astro. Se mantiene pendiente una corrección compatible; no se hace una degradación mayor forzada del framework.
- La carpeta inicial carece de `.git`; no se puede generar un diff contra historial existente.
