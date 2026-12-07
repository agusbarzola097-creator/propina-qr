# health

`GET /health` de mock-pay: sin autenticación, responde `200 { "status": "ok" }`.

- Interfaz expuesta: `createHealth()`, el plugin que registra `app.ts`.
- Flujo: sin datos ni dependencias. Hoy no consulta una base: eso llega con el esquema de cada servicio (docs/architecture.md, Salud y logs).
