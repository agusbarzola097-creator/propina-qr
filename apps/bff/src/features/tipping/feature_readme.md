# tipping

Rutas públicas de tip-web: `GET /tip/staff/{publicCode}`, `POST /tip/tips` (10 por minuto) y `GET /tip/tips/{tipId}`. Contrato: `docs/contracts/bff-public.md`.

- Interfaz expuesta: `createTipping(upstream)`, el plugin que registra `app.ts`.
- Flujo: el esquema de la ruta valida la forma; el controlador exige que `publicCode` cumpla `publicCodeSchema` y, si no, responde 404 `STAFF_NOT_FOUND` sin llamar a la api (un código como `..` nunca llega a una ruta de la api). Después llama al puerto `TipRepository` (cliente HTTP a la api, `data/http-tip.client.ts`) y el esquema de respuesta lo comprueba. Solo `GET /tip/staff` pasa por un caso de uso, `GetTipStaffUseCase`, que agrega `initials`. Los errores de negocio los lanza el cliente (`UpstreamHttpError`) y los relaya el manejador central.
