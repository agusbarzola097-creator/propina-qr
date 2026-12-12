# Contrato público del BFF

Lo que los frontends llaman. Los esquemas Zod de este documento viven en `packages/bff-contract`, y este documento es su especificación: si difieren, se corrige el código.

## Convenciones

- **Base**: el navegador llama a `/api/<ruta>` en el origen de su frontend; el proxy quita `/api` y reenvía al bff (`architecture.md`, Llamadas desde el navegador). Las rutas de abajo son las del bff.
- JSON en camelCase, UTF-8. Fechas y horas en ISO 8601 UTC (`2026-12-07T15:04:05.000Z`). Filtros de fecha en `YYYY-MM-DD`, interpretados en `America/Argentina/Buenos_Aires`, ambos extremos incluidos.
- **Montos** en centavos, enteros. Moneda siempre `"ARS"`.
- **Ids**: UUID v4. `publicCode`: 10 caracteres de base32 de Crockford en mayúsculas (`^[0-9A-HJKMNP-TV-Z]{10}$`).
- Toda respuesta de `/admin/*` lleva `Cache-Control: no-store`.
- Toda mutación con cuerpo exige `Content-Type: application/json`; otro tipo responde 415.

### Error

Una sola forma para todo error:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "amountCents: Expected integer", "details": [{ "path": "amountCents", "message": "Expected integer" }] } }
```

`message` es para quien desarrolla; los frontends muestran su propio texto según `code`. `details` aparece solo en `VALIDATION_ERROR`.

| Estado | `code` | Cuándo |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Cuerpo, query o parámetros fuera del esquema. |
| 401 | `UNAUTHENTICATED` | `/admin/*` sin sesión válida o vencida. |
| 401 | `INVALID_CREDENTIALS` | Login con email inexistente o contraseña incorrecta (indistinguibles). |
| 404 | `STAFF_NOT_FOUND`, `TIP_NOT_FOUND`, `RESTAURANT_NOT_FOUND`, `NOT_FOUND` | El recurso no existe. `STAFF_NOT_FOUND` en `/tip/*` también cubre personal inactivo. |
| 409 | `TIP_NOT_PAYABLE` | Se reintentó crear una propina con una clave cuya propina ya no está `pending` y no tiene checkout. |
| 413 | `PAYLOAD_TOO_LARGE` | Cualquier ruta: el cuerpo supera el límite (16 KB; 64 KB en el webhook). |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Mutación sin `application/json`. |
| 422 | `AMOUNT_OUT_OF_RANGE` | Monto fuera de `amount.minCents`..`amount.maxCents`. |
| 422 | `IDEMPOTENCY_KEY_REUSED` | Misma `Idempotency-Key` con otro cuerpo. |
| 422 | `RESTAURANT_NOT_FOUND` | Alta o edición de personal con un `restaurantId` inexistente. |
| 422 | `INVALID_DATE_RANGE` | `from` posterior a `to`. |
| 429 | `RATE_LIMITED` | Rate limit; trae `Retry-After` en segundos. |
| 500 | `INTERNAL_ERROR` | Error del bff, o la api rechazó al bff (configuración). |
| 502 | `PAYMENT_PROVIDER_UNAVAILABLE` | mock-pay no respondió al crear el pago. Reintentar con la misma `Idempotency-Key`. |
| 502 | `UPSTREAM_UNAVAILABLE` | La api no respondió o respondió 5xx. |

### Paginación

Query `page` (entero ≥ 1, por defecto 1) y `pageSize` (1 a 100, por defecto 20). Respuesta:

```json
{ "items": [], "page": 1, "pageSize": 20, "total": 0 }
```

Una página más allá del final devuelve `items` vacío.

### Rate limits (por IP del cliente)

| Ruta | Límite |
| --- | --- |
| `POST /tip/tips` | 10 por minuto |
| `POST /admin/login` | 5 por minuto |
| Todas las demás, salvo `/health` y `/webhooks/mock-pay` | 300 por minuto |

### Sesión

- `POST /admin/login` correcto responde con `Set-Cookie: pq_session=<valor>; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=28800` (`Secure` salvo con `COOKIE_SECURE=false`, que usa solo el entorno local por http).
- El valor es `base64url(JSON)` firmado con HMAC-SHA256: `{ "sub": "<adminId>", "email": "<email>", "role": "admin", "exp": <segundos unix> }`. Los frontends no lo leen.
- Vencimiento absoluto a las 8 h; no se renueva con el uso. Toda ruta `/admin/*` salvo `login` y `logout` exige la cookie y responde 401 `UNAUTHENTICATED` sin ella, con firma inválida o vencida.
- `POST /admin/logout` borra la cookie (`Max-Age=0`). No hay revocación del lado del servidor (ADR 0005).

## tip-web

### `GET /tip/staff/{publicCode}`

200:

```json
{
  "publicCode": "7KQ2M9XH4P",
  "displayName": "Ana Pérez",
  "initials": "AP",
  "avatarUrl": "https://example.com/ana.jpg",
  "restaurant": { "name": "Bar Central" },
  "currency": "ARS",
  "amount": { "minCents": 10000, "maxCents": 10000000, "suggestedCents": [100000, 200000, 500000] }
}
```

- `avatarUrl` puede ser `null`. `initials`: mayúsculas de la primera letra de la primera y la última palabra de `displayName` (una sola palabra: una letra).
- 404 `STAFF_NOT_FOUND` si el código no existe o la persona está inactiva. Un código con formato inválido también responde 404.

### `POST /tip/tips`

Header obligatorio `Idempotency-Key`: UUID v4. El formulario genera una al cargarse y otra cada vez que cambia algún valor.

```json
{ "publicCode": "7KQ2M9XH4P", "amountCents": 200000, "message": "¡Gracias!", "payerName": "Juan" }
```

| Campo | Regla |
| --- | --- |
| `publicCode` | Obligatorio. |
| `amountCents` | Obligatorio, entero. El rango (10000 a 10000000) lo valida la api: 422 `AMOUNT_OUT_OF_RANGE`. |
| `message` | Opcional, hasta 140 caracteres después de recortar espacios; vacío equivale a ausente. |
| `payerName` | Opcional, hasta 60 caracteres después de recortar espacios; vacío equivale a ausente. |

201, tanto la primera vez como al repetir la misma clave con el mismo cuerpo:

```json
{ "tipId": "0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11", "checkoutUrl": "https://<mock-pay>/checkout/pay_8fK2..." }
```

El frontend redirige a `checkoutUrl`. Errores: 400, 404 `STAFF_NOT_FOUND`, 409 `TIP_NOT_PAYABLE`, 422 `AMOUNT_OUT_OF_RANGE` o `IDEMPOTENCY_KEY_REUSED`, 429, 502.

### `GET /tip/tips/{tipId}`

200:

```json
{
  "tipId": "0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11",
  "status": "approved",
  "amountCents": 200000,
  "currency": "ARS",
  "staff": { "displayName": "Ana Pérez", "publicCode": "7KQ2M9XH4P" },
  "restaurant": { "name": "Bar Central" },
  "paidAt": "2026-12-07T15:04:05.000Z"
}
```

- `status`: `pending` | `approved` | `rejected` | `expired`. `paidAt` es `null` salvo en `approved`. No incluye `message` ni `payerName`. `staff.publicCode` permite volver a `/t/{publicCode}` para intentar de nuevo; no es secreto, va impreso en el QR.
- 404 `TIP_NOT_FOUND`. La pantalla de resultado consulta cada 2 s mientras el estado sea `pending`.

## backoffice-web

### `POST /admin/login`

`{ "email": "admin@example.com", "password": "..." }`. 200 con la cookie y `{ "admin": { "id": "...", "email": "admin@example.com", "role": "admin" } }`. 401 `INVALID_CREDENTIALS`, 429.

### `POST /admin/logout`

Sin cuerpo. 204, con o sin sesión.

### `GET /admin/me`

200 `{ "admin": { "id", "email", "role" } }` (tomado de la cookie, sin llamar a la api). 401.

### Locales

`Restaurant`:

```json
{ "id": "…", "name": "Bar Central", "address": "Av. Corrientes 1234, CABA", "createdAt": "2026-12-01T12:00:00.000Z" }
```

| Ruta | Cuerpo | Respuesta |
| --- | --- | --- |
| `GET /admin/restaurants` | — | 200 `{ "items": Restaurant[] }`, por nombre. Sin paginación. |
| `GET /admin/restaurants/{id}` | — | 200 `Restaurant`; 404. |
| `POST /admin/restaurants` | `{ "name": 1..120, "address": 1..200 }` | 201 `Restaurant`. |
| `PATCH /admin/restaurants/{id}` | `name` y/o `address`, al menos uno | 200 `Restaurant`; 404. |

Los textos se recortan antes de validar el largo.

### Personal

`Staff`:

```json
{
  "id": "…",
  "displayName": "Ana Pérez",
  "initials": "AP",
  "avatarUrl": null,
  "active": true,
  "publicCode": "7KQ2M9XH4P",
  "tipUrl": "https://<tip-web>/t/7KQ2M9XH4P",
  "restaurant": { "id": "…", "name": "Bar Central" },
  "createdAt": "2026-12-01T12:00:00.000Z"
}
```

| Ruta | Cuerpo o query | Respuesta |
| --- | --- | --- |
| `GET /admin/staff` | `?restaurantId=<uuid>&active=true\|false`, ambos opcionales | 200 `{ "items": Staff[] }`, por nombre. Sin paginación. |
| `GET /admin/staff/{id}` | — | 200 `Staff`; 404. |
| `POST /admin/staff` | `{ "restaurantId", "displayName": 1..80, "avatarUrl"?: URL https hasta 500 \| null }` | 201 `Staff` (`active: true`, `publicCode` generado). 422 `RESTAURANT_NOT_FOUND`. |
| `PATCH /admin/staff/{id}` | Cualquiera de `restaurantId`, `displayName`, `avatarUrl`, `active`, al menos uno | 200 `Staff`; 404; 422 `RESTAURANT_NOT_FOUND`. |

Desactivar es `PATCH { "active": false }`; no borra nada. `publicCode` no cambia nunca. Cambiar de local no mueve las propinas anteriores: cada propina guarda el local de cuando se creó.

### `GET /admin/staff/{id}/qr`

Query: `format=png|svg` (por defecto `png`), `download=true|false` (por defecto `false`).

- 200 `image/png` (1024 × 1024 px) o `image/svg+xml`, negro sobre blanco, corrección de errores M, margen de 4 módulos. Codifica `tipUrl`.
- `download=true` agrega `Content-Disposition: attachment; filename="qr-<publicCode>.<png|svg>"`; si no, `inline`.
- 404 `STAFF_NOT_FOUND`. Funciona también con personal inactivo.

### `GET /admin/tips`

Query, todos opcionales: `restaurantId`, `staffId`, `status` (uno de los cuatro), `from`, `to` (sobre `createdAt`; `YYYY-MM-DD`, no anterior a `1900-01-01`: antes es 400 `VALIDATION_ERROR`), `page`, `pageSize`. Orden: `createdAt` descendente.

200, con la forma de paginación y `items` de este tipo:

```json
{
  "id": "…",
  "status": "approved",
  "amountCents": 200000,
  "currency": "ARS",
  "message": "¡Gracias!",
  "payerName": "Juan",
  "staff": { "id": "…", "displayName": "Ana Pérez" },
  "restaurant": { "id": "…", "name": "Bar Central" },
  "providerPaymentId": "pay_8fK2…",
  "createdAt": "2026-12-07T15:00:00.000Z",
  "paidAt": "2026-12-07T15:04:05.000Z"
}
```

`message`, `payerName`, `providerPaymentId` y `paidAt` pueden ser `null`. 422 `INVALID_DATE_RANGE`.

### `GET /admin/summary`

Query obligatoria: `from`, `to` (`YYYY-MM-DD`, no anterior a `1900-01-01`: antes es 400 `VALIDATION_ERROR`). Cuenta solo propinas `approved` cuyo `paidAt` cae en el período.

```json
{
  "from": "2026-12-01",
  "to": "2026-12-31",
  "currency": "ARS",
  "totalCents": 900000,
  "approvedCount": 4,
  "byRestaurant": [{ "restaurant": { "id": "…", "name": "Bar Central" }, "totalCents": 700000, "approvedCount": 3 }],
  "byStaff": [{ "staff": { "id": "…", "displayName": "Ana Pérez", "active": true }, "restaurant": { "id": "…", "name": "Bar Central" }, "totalCents": 500000, "approvedCount": 2 }]
}
```

- `byRestaurant` tiene todos los locales, con 0 si no cobraron. `byStaff` tiene todo el personal activo, más el inactivo que cobró en el período, con 0 si no cobró. Ambos ordenados por `totalCents` descendente y luego por nombre. `byStaff[].restaurant` es el local de las propinas (en las filas en 0, el local actual de la persona); si una persona cobró en dos locales en el período, aparece una fila por local.
- 400 si falta `from` o `to`; 422 `INVALID_DATE_RANGE`.

## Otras rutas

- `GET /health`: `architecture.md`, Salud y logs.
- `POST /webhooks/mock-pay`: la llama mock-pay, no un frontend. Su comportamiento está en `bff-api.md`.
