# Trading SOL · Solfolio

Panel personal de SOL/USDT en **Astro + TypeScript estricto**, con componentes interactivos de React. Conserva el diseño aprobado de Solfolio y el laboratorio de simulación existente. No requiere cuentas, claves ni variables de entorno.

## Ejecutar

Requiere **Node.js 22.23.4 o posterior**; esta entrega se verificó con Node.js 24.1.0.

```sh
npm ci
npm run dev
# http://127.0.0.1:3000
```

```sh
npm run typecheck
npm run lint
npm test
npm run format:check
npm run build
npm start
```

Para probar otro puerto sin detener un servidor existente:

```sh
npm run dev -- --port 4321
```

Pruebas de navegador contra el **build de producción** (puerto 43917 libre):

```sh
npm run build
npx playwright install chromium
npm run test:e2e
# Alternativa si Google Chrome ya está instalado:
PLAYWRIGHT_CHANNEL=chrome npm run test:e2e
```

## GitHub Pages

El workflow `.github/workflows/deploy.yml` compila y publica desde `main`, con ejecución manual disponible en Actions. Sigue el flujo de [despliegue estático de Astro](https://docs.astro.build/en/guides/deploy/github/), con instalación `npm ci` y Node 24 explícitos. No cambia Settings ni activa Pages automáticamente.

Paso manual pendiente: **Settings → Pages → Build and deployment → Source → GitHub Actions**. Después, ejecutar o volver a ejecutar el workflow si el primer intento falló. URL prevista: `https://diemedina.github.io/sol-finance/`.

```sh
PUBLIC_DEPLOY_TARGET=github-pages npm run build
PUBLIC_DEPLOY_TARGET=github-pages npm run preview
PUBLIC_DEPLOY_TARGET=github-pages PLAYWRIGHT_CHANNEL=chrome npm run test:e2e
```

Con esa variable, Astro genera únicamente archivos estáticos en `dist/`, sin adaptador Node ni rutas `/api/*`. Se conservan React, fuentes locales y configuración del servidor de desarrollo; sin la variable siguen funcionando `npm run build`, `npm start` y las API locales. Los endpoints se registran desde `src/api/` solamente en modo Node.

En Pages, el navegador consulta directamente la [API pública de datos de Binance](https://github.com/binance/binance-spot-api-docs/blob/master/faqs/market_data_only.md), reutilizando los mismos esquemas, cálculos y timeout. No requiere claves ni congela precios durante el build. El acceso depende de la disponibilidad, CORS y restricciones regionales de Binance; si falla, la interfaz muestra su aviso habitual. Los datos locales siguen asociados al origen del navegador.

## Pantallas y comportamiento

- `/`: cotización SOL/USDT y máximo histórico de Binance; valor actual, escenario al máximo, SOL acumulados y capital invertido. Tenencia editable dentro de cada tarjeta y guardada explícitamente en `localStorage`.
- Gráfico de cierres diarios en períodos de 7, 30 y 90 días o un año. El último punto usa la misma cotización de la tarjeta. Se puede explorar con puntero o teclado.
- Comparación de capital invertido y valor actual, sin la barra del máximo histórico.
- `/laboratorio`: escenarios sintéticos reproducibles, configuración, simulación en Web Worker y exportación JSON. Conserva sus supuestos y limitaciones anteriores.
- `/api/market` y `/api/history`: endpoints públicos de solo lectura, con validación de datos, timeout y respuestas 503 cuando el proveedor falla.

Las cotizaciones se actualizan cada minuto. Los cierres diarios excluyen la vela en curso; el máximo se obtiene de los máximos mensuales disponibles del par en Binance. No representa un máximo universal entre exchanges. USD se presenta como aproximación de USDT.

La diferencia frente al capital aportado **solo contempla los SOL actuales**; no incluye USDT de ventas, comisiones ni historial de operaciones. El máximo es una referencia, no una predicción. No se inventan cotizaciones cuando el proveedor falla; si hay una anterior, se conserva con aviso.

## Organización

- `src/pages/`: páginas Astro prerenderizadas.
- `src/api/`: endpoints dinámicos registrados solamente en modo Node.
- `src/layouts/`: documento HTML, metadatos, fuentes Poppins locales y enlace para saltar al contenido.
- `src/components/`: interfaz reutilizable, gráficos, diálogo nativo y laboratorio.
- `src/modules/portfolio/`: validación de tenencia y coordinación de persistencia/cotizaciones.
- `src/modules/market/`: contratos validados y adaptador público de Binance, separado de la interfaz.
- `src/modules/{strategy,trading,risk,backtesting}/`: motor financiero previo, independiente de Astro y React. Decimal.js usa 40 dígitos; cantidades del motor cruzan fronteras como strings decimales.

Astro genera el HTML de ambas pantallas durante el build; React se hidrata con `client:load` para los datos locales y controles. El adaptador Node standalone atiende las API y sirve el resultado con `npm start`. No se consultan cotizaciones durante la compilación. No se desplegó ni se contrató infraestructura. La decisión anterior de Next.js/Vercel queda reemplazada para esta implementación; un despliegue en otro proveedor requiere elegir su adaptador.

Se conservan las claves `sol-portfolio-v1` y `sol-accumulator-config-v1`, sin migración destructiva. `localStorage` depende del navegador y del origen (dominio, protocolo y puerto): cambiar de puerto no traslada los datos del origen anterior. No hay sincronización remota ni guardado automático de resultados.

## Requisitos y decisiones

Ver [requisitos recuperados](docs/product-requirements.md) y [migración a Astro](docs/adr/0004-astro-migration.md). El chat inicialmente referenciado solo contenía el pedido de usar Astro; el diseño se recuperó del chat adicional indicado por el usuario. La carpeta recibida no tiene repositorio `.git`, por lo que no fue posible verificar diferencias contra commits anteriores.

## Límites del laboratorio

Los escenarios son sintéticos; no prueban rentabilidad histórica. Los parámetros de `exampleConfig` son hipótesis ilustrativas, no reglas verificadas de BingX. No conecta cuentas ni opera dinero real.

Se mantienen pendientes: datos históricos de simulación, política intravela, funding histórico, margen y liquidación oficiales, restricciones de órdenes, persistencia remota y métricas extendidas. No se agregaron reglas para resolverlos por suposición. Ver [modelo financiero](docs/financial-model.md).

## Herramientas y avisos pendientes

`@astrojs/check` se fija en 0.9.9 con `@astrojs/language-server` 2.16.7 porque el verificador más reciente falló en este entorno al cargar `@astrojs/astro2tsx` (`convertToTsx` indefinido). La comprobación incluye archivos Astro, TS y TSX. YAML se actualiza mediante un override compatible para corregir un aviso transitivo.

La auditoría de dependencias sigue reportando **5 avisos (3 moderados, 2 altos)** en la cadena de optimización SVG `astro → svgo → css-select/css-what/domutils`. La corrección automática propuesta cambia Astro a una versión mayor anterior; no se aplicó. La app usa un SVG local fijo y no recibe SVG del usuario. Estos avisos siguen pendientes de una corrección compatible del proveedor; las pruebas funcionales no los resuelven.

## Instalar en el teléfono (PWA)

Abrir la versión HTTPS publicada: https://diemedina.github.io/sol-finance/.

- **iPhone / Safari:** menú Compartir → Agregar a pantalla de inicio. Si aparece la opción «Abrir como app web», mantenerla activada.
- **Android / Chrome:** menú ⋮ → Instalar aplicación o Agregar a pantalla principal (el nombre varía según la versión).

Se agrega un ícono de Solfolio y la app se abre en su propia ventana. Los íconos PNG incluyen versiones de 192/512 px, una máscara para Android y el ícono de Apple de 180 px. El manifiesto, el inicio y el alcance respetan `/sol-finance/` en GitHub Pages y `/` en modo local.

El service worker se genera solo al compilar, con una versión derivada del contenido. Guarda las páginas, fuentes, scripts, worker del laboratorio e íconos; después de una primera carga completa con internet, permite reabrir el portfolio y ejecutar escenarios sintéticos sin conexión. La tenencia permanece en `localStorage`. Las API y cotizaciones de Binance quedan fuera de la caché: al reabrir sin conexión no se presenta una cotización antigua como actual y se muestra un aviso explícito. Las rutas no guardadas muestran una página de recuperación.

Las actualizaciones se instalan en segundo plano y se activan al cerrar las ventanas de la app anterior y volver a abrirla. Solo se limpian cachés de Solfolio del mismo alcance; no se toca el almacenamiento de otras apps ni la tenencia. En desarrollo no se registra el service worker. Para probarlo, usar `npm run build` y `npm start`; en GitHub Pages usar el build estático existente. La instalación requiere HTTPS o localhost y la experiencia del menú depende del navegador. Borrar los datos del sitio también elimina la tenencia guardada.

Validación de PWA: `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e -- pwa.spec.ts`. Para el build de Pages: `PUBLIC_DEPLOY_TARGET=github-pages npm run build` y luego `PUBLIC_DEPLOY_TARGET=github-pages PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`.

Referencias: [PWA instalable (MDN)](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable), [service workers (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers), [agregar a inicio en iPhone (Apple)](https://support.apple.com/guide/iphone/iph42ab2f3a7/ios).
