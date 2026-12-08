# shared

- `bff/`: transporte al bff. `transport.ts` hace una llamada sin lanzar (`unreachable` o respuesta), `server.ts` (`server-only`) usa `BFF_INTERNAL_URL` leída en tiempo de ejecución y reenvía `x-forwarded-for` y `x-request-id` (`forwarded-headers.ts`), `browser.ts` llama a `/api/*` del mismo origen. Cada feature mapea las respuestas en su `lib/`.
- `money/`: `formatArs(cents)`.
- `ui/`: primitivas (su propio readme).
