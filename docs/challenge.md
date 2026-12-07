# Enunciado del desafío: Propina QR

Copia del enunciado recibido, como fuente de los requisitos. El plan (`plan.md`) dice qué se hace y en qué orden; las decisiones están en `adr/`.

## Contexto y objetivo

Construir y desplegar Propina QR: una app web donde un cliente de un bar o restaurante escanea el QR personal de un mozo o moza, elige un monto y paga la propina en una plataforma de pagos simulada (mock). Un backoffice permite a los administradores dar de alta locales y personal, generar los QR y ver las propinas cobradas.

Se evalúa si se puede diseñar, construir y poner en producción un sistema distribuido pequeño pero realista:

- Separar responsabilidades entre frontend, BFF, API y backoffice.
- Integrar un proveedor de pagos externo con redirección a checkout y notificaciones por webhook.
- Desplegar todo en Railway desde GitHub, con variables de entorno, base de datos y red privada.
- Escribir código mantenible, con tests y documentación que otra persona pueda seguir.

No se evalúa el diseño visual en sí, sino que la experiencia sea clara y funcione bien en el celular.

## Componentes

Cinco servicios desplegables más una base de datos, cada uno como servicio propio en el mismo proyecto de Railway.

| Servicio | Responsabilidad | Público |
| --- | --- | --- |
| tip-web | Pantalla que abre el QR: muestra al mozo/a, deja elegir monto y mensaje, redirige al checkout y muestra el resultado. Mobile-first. | Sí |
| backoffice-web | Panel de administración: login, locales, personal, QR, listado de propinas y totales. | Sí |
| bff | Única puerta de entrada de los dos frontends. Adapta respuestas, maneja la sesión del backoffice, nunca expone la API. Sin lógica de negocio ni base propia. | Sí |
| api | Lógica de negocio y dueña de la base: locales, personal, propinas, estados de pago. Crea el pago en mock-pay y recibe sus webhooks. | No, salvo la ruta del webhook |
| mock-pay | Plataforma de pagos simulada: crea pagos, sirve checkout, notifica por webhook. Como si fuera de un tercero: almacenamiento propio, sin compartir código de dominio con la API. | Sí |
| PostgreSQL | Persistencia de la API. Plugin de Railway. | No |

Se acepta un BFF compartido o uno por frontend, justificado en el README. La API no debe ser alcanzable desde internet salvo el webhook; una alternativa válida es que el webhook entre por el BFF y este lo reenvíe por la red privada.

## Flujos

### Cliente (tip-web)

1. Escanea el QR: URL pública `https://tip-web.../t/{codigo}`, con `codigo` opaco (no el id de la base).
2. Ve nombre y foto o avatar del mozo/a y el nombre del local. Si el código no existe o el mozo/a está inactivo, ve un mensaje claro y no puede pagar.
3. Elige monto: sugeridos ($1.000, $2.000, $5.000) o libre. Opcional: mensaje (máx. 140) y su nombre.
4. Toca Pagar propina: se crea la propina `pending` y se redirige al checkout de mock-pay.
5. En el checkout aprueba o rechaza.
6. Vuelve a una pantalla de resultado (aprobado, rechazado o procesando) que consulta el estado real al backend, sin confiar en los parámetros de la URL de retorno.

### Administrador (backoffice-web)

1. Login con email y contraseña; sin sesión no se ve ninguna pantalla.
2. Crea y edita locales (nombre, dirección).
3. Crea, edita y desactiva personal (nombre, foto o iniciales, local). Desactivar no borra el historial.
4. Ve y descarga el QR de cada mozo/a en PNG o SVG, listo para imprimir.
5. Listado de propinas con filtros por local, mozo/a, estado y rango de fechas, de la más reciente a la más antigua, paginado.
6. Resumen: total cobrado (solo aprobadas) por mozo/a y por local en el período.

### Mozo/a (bonus)

Acceso propio para ver solo sus propinas y su total del mes.

## mock-pay

Servicio independiente con API key y almacenamiento propios.

| Método y ruta | Quién lo llama | Qué hace |
| --- | --- | --- |
| `POST /v1/payments` | api, con `Authorization: Bearer <API_KEY>` | Crea un pago: `amount` (centavos), `currency` (ARS), `description`, `external_reference`, `notification_url`, `return_url`. Exige `Idempotency-Key`: misma clave, mismo pago. Responde 201 con `id`, `status: "pending"`, `checkout_url`. |
| `GET /v1/payments/{id}` | api | El pago con su estado actual, para conciliar. |
| `GET /checkout/{id}` | navegador | Monto, descripción y botones Aprobar, Rechazar, Dejar pendiente (o tarjetas de prueba: 0001 aprueba, 0002 rechaza). |
| `POST /checkout/{id}/confirm` | la página de checkout | Cambia el estado, redirige a `return_url?payment_id=...` y dispara el webhook. |

- Estados: `pending` → `approved` \| `rejected` \| `expired`. Un `pending` vence a los 15 minutos. Un estado final no cambia nunca más.
- Webhook: `POST notification_url` con `{ "id": "evt_...", "type": "payment.updated", "data": { "payment_id", "status", "external_reference" } }`, firmado con HMAC-SHA256 sobre el cuerpo en `X-MockPay-Signature`. El receptor responde 401 si no coincide.
- Si el receptor no responde 2xx, al menos 3 reintentos con backoff (10 s, 1 min, 5 min).
- Modos por variable de entorno: enviar cada webhook dos veces; demorarlo 30 segundos.
- Panel mínimo: lista de pagos y de webhooks enviados con resultado (código, intentos).

## Modelo de datos (mínimo)

| Entidad | Campos |
| --- | --- |
| Restaurant | id, name, address, createdAt |
| Staff | id, restaurantId, displayName, avatarUrl, publicCode (único, opaco), active |
| Tip | id, staffId, amountCents, currency, message, payerName, status, providerPaymentId, createdAt, paidAt |
| PaymentEvent | id, providerEventId (único), tipId, type, payload, receivedAt |
| AdminUser | id, email, passwordHash, role |

Montos como enteros en centavos.

## Endpoints del BFF

| Método y ruta | Usado por | Efecto |
| --- | --- | --- |
| `GET /tip/staff/{publicCode}` | tip-web | Nombre, avatar y local. 404 si no existe o está inactivo. |
| `POST /tip/tips` | tip-web | `{ publicCode, amountCents, message?, payerName? }`. Monto entre $100 y $100.000. Devuelve `{ tipId, checkoutUrl }`. |
| `GET /tip/tips/{tipId}` | tip-web | Estado para la pantalla de resultado. |
| `POST /admin/login`, `POST /admin/logout` | backoffice-web | Sesión (cookie HttpOnly o JWT). |
| `GET/POST/PATCH /admin/restaurants` | backoffice-web | ABM de locales. |
| `GET/POST/PATCH /admin/staff` | backoffice-web | ABM de personal. |
| `GET /admin/staff/{id}/qr` | backoffice-web | Imagen del QR. |
| `GET /admin/tips?restaurantId&staffId&status&from&to&page` | backoffice-web | Listado paginado. |
| `GET /admin/summary?from&to` | backoffice-web | Totales aprobados por mozo/a y por local. |

La API expone el equivalente interno más `POST /webhooks/mock-pay`. El contrato BFF ↔ API se documenta (OpenAPI o Markdown).

## Requisitos no funcionales

**Pagos y consistencia**
- El webhook es la fuente de verdad: `approved` solo por webhook válido o por `GET /v1/payments/{id}`, nunca por la URL de retorno.
- Idempotencia: un webhook repetido no duplica nada ni cambia un estado final; crear el pago usa `Idempotency-Key` contra el doble clic.
- Conciliación: un job periódico consulta los `pending` de más de 15 minutos.
- El monto lo valida el servidor.

**Seguridad**
- Firma del webhook con comparación en tiempo constante.
- Contraseñas con bcrypt o argon2; `/admin/*` sin sesión responde 401.
- Secretos solo en variables de Railway; `.env.example` sin valores; ningún secreto en git.
- CORS limitado a los dos frontends; validación de todo input con esquema.
- Rate limit en `POST /tip/tips` y en el login.
- Logs JSON sin contraseñas, tokens ni datos de tarjeta.

**Calidad**
- Unit tests: totales, transiciones de estado, validación de montos.
- Integración del webhook: firma inválida, duplicado, pago inexistente.
- Al menos un e2e (Playwright) del pago aprobado en viewport de celular.
- `GET /health` en cada servicio. ESLint + Prettier.

**Experiencia**
- tip-web mobile-first (390 px), funciona en escritorio.
- Botones grandes, cargas visibles, errores sin jerga.
- Del QR al checkout, no más de dos pantallas.

## Infraestructura

**GitHub**: monorepo `apps/*`; `main` protegida, todo por PR chico con descripción; Conventional Commits; Actions con lint, typecheck y tests en cada PR (rojo no se mergea); issues y Project board.

**Railway**: un servicio por componente, deploy automático al mergear a `main`, root directory y watch paths por servicio; base con variable de referencia (`${{Postgres.DATABASE_URL}}`); BFF → API por `http://api.railway.internal:<puerto>`; dominios públicos para tip-web, backoffice-web, bff y mock-pay; healthcheck en `/health`; migraciones automáticas en cada deploy; seed con un admin, dos locales y cuatro mozos/as.

**Local**: `docker compose up` (o un comando documentado) levanta todo, base incluida.

## Alcance

**Mínimo**: los cinco servicios en Railway de punta a punta; flujo QR → monto → checkout → resultado; webhook firmado, idempotente y con reintentos; backoffice completo; API inaccesible salvo el webhook; unit, integración del webhook y un e2e; CI y deploy automático; README completo.

**Bonus**: acceso del mozo/a; tiempo real en el backoffice (SSE/WebSocket); reembolsos (`payment.refunded`); webhook en cola (BullMQ + Redis); entornos de PR en Railway; exportar CSV; monitoreo; propina como porcentaje de la cuenta.

## Entregables

1. Link al repo.
2. URLs públicas de tip-web, backoffice-web y mock-pay.
3. Credenciales de prueba y un QR de ejemplo.
4. README: diagrama, cómo correr en local, variables por servicio, decisiones con alternativas descartadas, qué quedó afuera.
5. Video de 3 a 5 minutos (opcional, recomendado).
6. Contrato de la API (OpenAPI o Markdown).
