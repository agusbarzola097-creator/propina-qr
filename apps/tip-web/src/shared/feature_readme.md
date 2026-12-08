# shared

- `bff/`: transporte al bff. `transport.ts` hace una llamada sin lanzar (`unreachable` o respuesta), `server.ts` usa `BFF_INTERNAL_URL` leída en tiempo de ejecución, `browser.ts` llama a `/api/*` del mismo origen. Cada feature mapea las respuestas en su `lib/`.
- `money/`: `formatArs(cents)`.
- `ui/`: primitivas (su propio readme).
