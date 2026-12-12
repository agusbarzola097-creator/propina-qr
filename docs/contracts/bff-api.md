# Contrato interno bff ↔ api

Lo que el bff le pide a la api por la red privada, y el reenvío del webhook. La api no tiene dominio público (ADR 0003): nadie más que el bff la llama.

## Convenciones

- Base: `API_INTERNAL_URL` (`http://api.railway.internal:8080` en Railway).
- JSON, ids, fechas, montos, forma de error y paginación: iguales a `bff-public.md`, Convenciones. Los `code` de error son los mismos, más los que solo usa la api (`UNAUTHORIZED_CALLER`, `INVALID_SIGNATURE`, `INVALID_PAYLOAD`, `PAYMENT_MISMATCH`), definidos abajo; la tabla de relay dice qué ve el frontend.
- Toda mutación con cuerpo exige `Content-Type: application/json`.
- Timeouts del bff: 10 s para `POST /v1/tips` (incluye la llamada a mock-pay, que tiene 5 s); 5 s para el resto.

## Autenticación del bff

Además de la red privada, cada request lleva:

| Header | Valor | Regla en la api |
| --- | --- | --- |
| `X-Internal-Token` | `INTERNAL_API_TOKEN` | Obligatorio en todas las rutas salvo `GET /health`. Comparación en tiempo constante. Falta o no coincide: 401 `UNAUTHORIZED_CALLER`. |
| `X-Request-Id` | Id del request en el bff | Se loguea; si falta, la api genera uno. |
| `X-Actor-Id` | `sub` de la sesión | Solo en `/v1/admin/*`, opcional. Se loguea para auditoría; la api no autoriza con él. |

La autorización de administrador la hace el bff (la sesión es suya); la api confía en cualquier request con el token. El acceso por mozo/a, si llega, obliga a mover esa autorización a la api.

## Cómo relaya errores el bff

| La api responde | El bff responde |
| --- | --- |
| 400, 404, 409, 422 | El mismo estado, `code` y `message` (y `details` en 400). |
| 502 `PAYMENT_PROVIDER_UNAVAILABLE` | Igual. |
| 401 `UNAUTHORIZED_CALLER` | 500 `INTERNAL_ERROR`, y loguea error: es configuración, no una sesión vencida. |
| Otro 5xx, timeout o conexión rechazada | 502 `UPSTREAM_UNAVAILABLE`. |

## Rutas

| bff (`bff-public.md`) | api | Diferencias |
| --- | --- | --- |
| `GET /tip/staff/{publicCode}` | `GET /v1/staff/by-code/{publicCode}` | La api no manda `initials`; el bff la agrega. |
| `POST /tip/tips` | `POST /v1/tips` | Ninguna. El bff reenvía `Idempotency-Key`. |
| `GET /tip/tips/{tipId}` | `GET /v1/tips/{tipId}` | Ninguna. |
| `POST /admin/login` | `POST /v1/admin/auth/verify` | Ver abajo. |
| `POST /admin/logout`, `GET /admin/me` | — | Solo bff. |
| `GET /admin/restaurants`, `GET /admin/restaurants/{id}`, `POST`, `PATCH` | `/v1/admin/restaurants`, `/v1/admin/restaurants/{id}` | Ninguna. |
| `GET /admin/staff`, `GET /admin/staff/{id}`, `POST`, `PATCH` | `/v1/admin/staff`, `/v1/admin/staff/{id}` | La api no manda `initials` ni `tipUrl`; el bff los agrega (`tipUrl = TIP_WEB_PUBLIC_URL + "/t/" + publicCode`). |
| `GET /admin/staff/{id}/qr` | `GET /v1/admin/staff/{id}` | El bff dibuja el QR con los datos del personal. |
| `GET /admin/tips` | `GET /v1/admin/tips` | Ninguna. Misma query. |
| `GET /admin/summary` | `GET /v1/admin/summary` | Ninguna. Misma query. |
| `POST /webhooks/mock-pay` | `POST /webhooks/mock-pay` | Reenvío crudo, ver abajo. |

"Ninguna" significa que cuerpo, query, estado y respuesta son los de `bff-public.md` para esa ruta. Las reglas de negocio de esos documentos (rango de montos, idempotencia, filtros, cálculo del resumen) las aplica la api; el bff valida solo la forma.

### `POST /v1/admin/auth/verify`

Cuerpo: `{ "email", "password" }`. La api normaliza el email (minúsculas, sin espacios) y compara con argon2id; si el email no existe, igual verifica contra un hash fijo para que el tiempo de respuesta no lo delate.

- 200 `{ "admin": { "id", "email", "role": "admin" } }`. El bff arma la cookie con esto.
- 401 `INVALID_CREDENTIALS`, igual para email inexistente y contraseña incorrecta.

### `POST /v1/tips`, en detalle

Lo que hace la api, en orden:

1. Valida la forma (400) y busca personal activo por `publicCode` (404 `STAFF_NOT_FOUND`); valida el rango del monto (422 `AMOUNT_OUT_OF_RANGE`).
2. Busca una propina con esa `Idempotency-Key`. Si existe con otro cuerpo (huella SHA-256 de `publicCode`, `amountCents`, `message` y `payerName` normalizados): 422 `IDEMPOTENCY_KEY_REUSED`. Si existe con `checkoutUrl`: 201 con esa propina. Si existe `pending` sin `checkoutUrl`: sigue en el paso 4 con esa propina. Si existe en estado final sin `checkoutUrl`: 409 `TIP_NOT_PAYABLE`.
3. Inserta la propina `pending` con el local actual de la persona.
4. Llama a `POST /v1/payments` de mock-pay con `Idempotency-Key: tip-{tipId}`, `amount = amountCents`, `currency = "ARS"`, `description = "Propina para {displayName} en {restaurant.name}"`, `external_reference = tipId`, `notification_url = WEBHOOK_NOTIFICATION_URL`, `return_url = TIP_WEB_PUBLIC_URL + "/resultado/" + tipId`. La propina guarda `description`, `notification_url` y la base de `return_url` del primer intento, y un reintento con la misma `Idempotency-Key` los reenvía tal cual aunque el nombre, el local o la configuración hayan cambiado. Timeout 5 s, sin reintento automático. Error o timeout: 502 `PAYMENT_PROVIDER_UNAVAILABLE`.
5. Guarda `provider_payment_id` y `checkout_url` y responde 201.

## `POST /webhooks/mock-pay`

### En el bff (ruta pública)

- No parsea el cuerpo: lo lee como bytes (`parseAs: 'buffer'`, límite 64 KB) y exige `Content-Type: application/json` (415 si no). Es la única ruta del bff sin esquema de cuerpo, a propósito: validarlo es trabajo de la api, después de la firma.
- Reenvía a `POST {API_INTERNAL_URL}/webhooks/mock-pay` los mismos bytes, con `Content-Type` y `X-MockPay-Signature` tal como llegaron, más `X-Internal-Token` y `X-Request-Id`. Ningún otro header.
- Devuelve a mock-pay el estado y el cuerpo de la api sin traducirlos, para que los reintentos de mock-pay sigan la respuesta real. Si la api no responde en 5 s o rechaza la conexión: 502 `UPSTREAM_UNAVAILABLE`, y mock-pay reintenta.
- Sin rate limit ni CORS. No conoce el secreto del webhook.

### En la api

En este orden:

1. `X-Internal-Token` (401 `UNAUTHORIZED_CALLER`).
2. Firma: HMAC-SHA256 hex de los bytes crudos con `MOCKPAY_WEBHOOK_SECRET`, comparado en tiempo constante (`crypto.timingSafeEqual`, con chequeo previo de largo) contra `X-MockPay-Signature`. Falta o no coincide: 401 `INVALID_SIGNATURE`.
3. Parseo y esquema del cuerpo (`mock-pay.md`, Webhooks): 400 `INVALID_PAYLOAD`.
4. Busca la propina por `data.external_reference`. No existe: 404 `TIP_NOT_FOUND` y no guarda nada. Existe con otro `provider_payment_id` no nulo: 409 `PAYMENT_MISMATCH`, loguea error y no guarda nada. Si su `provider_payment_id` es nulo, lo completa.
5. En una transacción: inserta el `payment_event` (`ON CONFLICT (provider_event_id) DO NOTHING`); si ya existía, termina con 204. Si no, aplica la transición de `architecture.md`, Estados de una propina; un estado final previo deja el evento guardado y la propina igual.
6. 204 sin cuerpo.

Cualquier otro error (base caída) es 500, y mock-pay reintenta.
