# health

`GET /health` del bff: sin autenticación, responde `200 { "status": "ok" }`.

- Interfaz expuesta: `createHealth()`, el plugin que registra `app.ts`.
- Flujo: sin datos ni dependencias. El bff no consulta a la api (docs/architecture.md, Salud y logs), para que una caída de la api no tumbe su deploy.
