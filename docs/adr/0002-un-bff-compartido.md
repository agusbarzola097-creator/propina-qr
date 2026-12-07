# 0002. Un BFF compartido

Estado: aceptada.

## Contexto

El enunciado acepta un BFF compartido o uno por frontend, siempre justificado. Los dos frontends necesitan cosas distintas: tip-web es público, sin sesión, y usa tres rutas; el backoffice necesita sesión y un ABM completo. Ninguno de los dos agrega datos de más de un servicio, porque detrás hay una sola api.

## Decisión

Un solo servicio `bff` para los dos frontends, con las rutas separadas por prefijo (`/tip/*` y `/admin/*`) y features que siguen a cada cliente (`architecture.md`, Features por servicio).

## Alternativas descartadas

- **Un BFF por frontend**: es el diseño de manual cuando dos clientes tienen modelos de sesión distintos, y acá los tienen. Pero significa un servicio más en Railway, con su Dockerfile, healthcheck, variables, CORS, rate limit, logs y transporte a la api, todo duplicado, para dos conjuntos de rutas que no comparten estado. En una semana, ese costo no compra ningún aislamiento que se use.
- **Sin BFF, los frontends llaman a la api**: el enunciado lo prohíbe; además la api tendría que manejar sesiones de navegador y CORS, y quedaría expuesta a internet.

## Consecuencias

- Los dos frontends comparten un único punto de falla: si el bff cae, caen los dos.
- Una exigencia de un cliente puede tocar al otro (por ejemplo, el rate limit global por IP es uno solo).
- Separarlo después es mecánico: los prefijos y las features ya están separados, y la sesión solo la usa `/admin/*`.
