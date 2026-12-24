# ADR 0002 — Despliegue del MVP sin abono

Estado: aceptado por el requisito de costo cero. Fecha: 2026-12-23.

## Decisión

Mantener TypeScript, Next.js App Router, React, Tailwind/shadcn, Decimal.js, Zod y Vitest. Desplegar la futura web y sus Route Handlers en Vercel Hobby, sujeto a elegibilidad de uso personal no comercial. Usar PostgreSQL de Neon Free y Prisma cuando se implemente persistencia. No contratar planes pagos, dominio propio ni infraestructura siempre encendida para el MVP.

El núcleo financiero existente sigue independiente de los proveedores. No se agrega Next.js ni base de datos en este incremento: la prioridad sigue siendo validar el dominio. Esta decisión fija el destino de la futura aplicación, no significa que la web ya sea desplegable.

## Distribución de trabajo

- Navegador: interfaz y simulaciones interactivas en Web Worker para no bloquear la pantalla. Solo datos públicos o importados por el usuario; ninguna clave privada.
- Route Handlers: validación, consultas paginadas, configuración y resultados resumidos. No ejecutar años de velas dentro de una petición.
- Neon: configuraciones, aportes, operaciones y resúmenes de simulaciones. Conexiones agrupadas compatibles con el adaptador Prisma elegido; verificar versiones al integrar.
- Equipo local: descarga y archivo de históricos voluminosos, backtests largos y barridos de parámetros. Guardar datasets localmente, no toda la serie de velas y snapshots en la base gratuita. Definir posteriormente importación/exportación explícita de resultados.
- Sin Redis, VPS, contenedores en producción ni workers permanentes. Docker queda opcional para desarrollo local.

## Alcance del costo cero

La tarifa gratuita depende del proveedor, de sus términos y de permanecer dentro de cuotas. No existe garantía perpetua. Usar los subdominios gratuitos del hosting. No habilitar upgrades automáticos ni servicios pagos. Si se alcanza una cuota, aceptar pausa/restricción, reducir uso o ejecutar localmente.

Vercel Hobby está orientado a proyectos personales no comerciales; verificar elegibilidad antes del despliegue, especialmente si cambia el uso del producto. Sus funciones tienen límites de tiempo: no sirven para procesos permanentes. Neon Free limita cómputo, almacenamiento y transferencia y suspende cómputo inactivo. Evitar registrar cada tick o cada snapshot en PostgreSQL; retención limitada y borrado explícito.

Un bot que opere continuamente, monitorice WebSockets y gestione dinero real requiere otra decisión arquitectónica y de disponibilidad. No prometer ejecución 24/7 confiable sin costo con esta arquitectura. Los límites de entrada o salida de red y el acceso a BingX desde la región elegida se validarán antes de conectar el exchange.

## Alternativas

Cloudflare ofrece hosting/Workers gratuitos, pero introducir compatibilidad de Next.js y restricciones de CPU no aporta una ventaja clara al MVP actual. Una web estática sin base de datos podría reducir dependencias, pero no resolvería persistencia entre dispositivos. Se conserva como alternativa si el proyecto queda exclusivamente local.

## Fuentes oficiales

Consultar otra vez antes de desplegar: las cuotas y condiciones cambian.

- https://vercel.com/docs/plans/hobby
- https://vercel.com/docs/plans
- https://neon.com/docs/introduction/plans
- https://developers.cloudflare.com/workers/platform/pricing/
