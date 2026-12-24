# ADR 0003 — Laboratorio web en navegador

Estado: aceptado. El usuario autoriza comenzar la aplicación.

Se incorpora Next.js App Router y React con Tailwind, manteniendo intacta la independencia del dominio. El laboratorio usa un Web Worker que invoca el mismo motor de backtesting; los datos que cruzan la frontera son strings decimales y valores serializables. Number se usa para presentación/gráficos, no para contabilidad.

Los escenarios sintéticos son fixtures de la capa de aplicación, no infraestructura histórica ni nuevas reglas de estrategia. Se identifican claramente en la pantalla y el JSON. El resultado incluye la configuración ejecutada para evitar que una edición posterior cambie su interpretación.

Se posponen Route Handlers, Prisma y Neon porque aún no se requiere persistencia remota. No agregar un backend vacío ni exponer datos personales sin autenticación. La configuración se guarda explícitamente en localStorage con validación estructural al recuperar y validación financiera al ejecutar. Los resultados no se guardan automáticamente.

Se usan controles HTML nativos accesibles y componentes pequeños de la app; shadcn/ui se incorporará cuando existan necesidades de interacción que lo justifiquen. Se verifica el flujo con Playwright, además de pruebas del dominio y compilación de producción. El diseño no modifica los supuestos financieros pendientes.
