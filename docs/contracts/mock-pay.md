# mock-pay: documentación de la API

mock-pay es un proveedor de pagos simulado. Se documenta como lo haría un tercero: quien lo integra (la api) no ve su código ni su base, solo esto. Las variables que lo configuran están en `../configuration.md`.

## Generalidades

- Base: `MOCKPAY_PUBLIC_URL` (`https://<dominio-de-mock-pay>`). Solo HTTPS en producción.
- JSON en snake_case. Montos en centavos, enteros. Única moneda soportada: `ARS`. Fechas ISO 8601 UTC.
- **Autenticación** de `/v1/*`: `Authorization: Bearer <MOCKPAY_API_KEY>`, comparada en tiempo constante. Falta o no coincide: 401 `unauthorized`.
- **Errores** de `/v1/*`:

```json
{ "error": { "code": "invalid_request", "message": "amount must be a positive integer", "param": "amount" } }
```

| Estado | `code` | Cuándo |
| --- | --- | --- |
| 400 | `invalid_request` | Cuerpo fuera del esquema; `param` nombra el campo. |
| 400 | `idempotency_key_missing` | `POST /v1/payments` sin `Idempotency-Key`, o con una de más de 255 caracteres. |
| 401 | `unauthorized` | API key ausente o inválida. |
| 404 | `payment_not_found` | El id no existe. |
| 422 | `idempotency_key_reused` | La clave ya se usó con otro cuerpo. |

## El pago

```json
{
  "id": "pay_8fK2q9LmZx4TbV7nR1sYc3Ud",
  "status": "pending",
  "amount": 200000,
  "currency": "ARS",
  "description": "Propina para Ana Pérez en Bar Central",
  "external_reference": "0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11",
  "notification_url": "https://<receptor>/webhooks/mock-pay",
  "return_url": "https://<comercio>/resultado/0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11",
  "checkout_url": "https://<mock-pay>/checkout/pay_8fK2q9LmZx4TbV7nR1sYc3Ud",
  "created_at": "2026-12-07T15:00:00.000Z",
  "expires_at": "2026-12-07T15:15:00.000Z",
  "updated_at": "2026-12-07T15:00:00.000Z"
}
```

- `id`: `pay_` seguido de 24 caracteres `[A-Za-z0-9]`.
- **Estados**: `pending` → `approved` | `rejected` | `expired`. Un estado final no cambia nunca más.
- **Vencimiento**: un pago `pending` vence en `expires_at` (`created_at` + `MOCKPAY_PAYMENT_TTL_SECONDS`, 15 minutos por defecto). Un proceso interno lo pasa a `expired` dentro de los 30 s siguientes y notifica por webhook; hasta entonces `GET` puede seguir mostrándolo `pending`.

## `POST /v1/payments`

Headers: `Authorization`, `Content-Type: application/json`, `Idempotency-Key` (1 a 255 caracteres ASCII imprimibles).

```json
{
  "amount": 200000,
  "currency": "ARS",
  "description": "Propina para Ana Pérez en Bar Central",
  "external_reference": "0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11",
  "notification_url": "https://<receptor>/webhooks/mock-pay",
  "return_url": "https://<comercio>/resultado/0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11"
}
```

| Campo | Regla |
| --- | --- |
| `amount` | Entero entre 1 y 1000000000. |
| `currency` | `"ARS"`. |
| `description` | 1 a 200 caracteres. |
| `external_reference` | 1 a 255 caracteres. mock-pay no lo interpreta: lo devuelve en el pago y en el webhook. |
| `notification_url`, `return_url` | URL absoluta `http` o `https`, hasta 2000 caracteres. |

Respuesta: 201 con el pago (`status: "pending"`).

**Idempotencia**:

- La clave identifica la operación para siempre (no vence) y para toda la API key.
- Misma clave y mismo cuerpo: 201 con el mismo pago, tal como esté ahora, y el header `Idempotent-Replayed: true`. No se crea otro pago.
- Misma clave y otro cuerpo (cualquier campo distinto): 422 `idempotency_key_reused`. Se eligió 422 porque es lo que propone el borrador IETF del header `Idempotency-Key` para una clave reutilizada con otro contenido.
- Dos requests simultáneos con la misma clave crean un solo pago; el segundo recibe la respuesta de repetición.

## `GET /v1/payments/{id}`

200 con el pago. 404 `payment_not_found`. Es lo que usa el integrador para conciliar.

## Checkout

Páginas HTML servidas por mock-pay, sin autenticación: el id del pago es el secreto.

### `GET /checkout/{id}`

- Pago `pending`: muestra monto, moneda y descripción, y tres botones (Aprobar, Rechazar, Dejar pendiente) en un formulario que hace `POST /checkout/{id}/confirm`.
- Pago en estado final o vencido: muestra el estado y un enlace a `return_url?payment_id={id}`.
- Id inexistente: 404 con una página de error.

### `POST /checkout/{id}/confirm`

Cuerpo `application/x-www-form-urlencoded`: `action=approve|reject|leave_pending`.

| Situación | Efecto | Respuesta |
| --- | --- | --- |
| `pending`, `approve` o `reject` | Pasa a `approved` o `rejected` y, en la misma transacción, crea el evento y su entrega. | 303 a `return_url` con `payment_id={id}` agregado a su query. |
| `pending`, `leave_pending` | Ninguno; no hay webhook. | 303 igual. |
| `pending` pero `expires_at` ya pasó | Pasa a `expired` y crea su evento. | 303 igual. |
| Estado final | Ninguno (un doble envío no hace nada). | 303 igual. |
| `action` inválida | — | 400 con una página de error. |
| Id inexistente | — | 404 con una página de error. |

El `payment_id` de la redirección es informativo: el integrador no debe dar por aprobado un pago por haber vuelto, sino por el webhook o por `GET /v1/payments/{id}`.

## Webhooks

### Cuándo

Cada vez que un pago cambia de estado (a `approved`, `rejected` o `expired`) se crea un evento y se envía a la `notification_url` del pago.

### Request

`POST {notification_url}` con:

| Header | Valor |
| --- | --- |
| `Content-Type` | `application/json` |
| `X-MockPay-Signature` | HMAC-SHA256 del cuerpo crudo, en hexadecimal en minúsculas (64 caracteres), con `MOCKPAY_WEBHOOK_SECRET` como clave. Sin prefijo. |
| `User-Agent` | `mock-pay-webhooks/1.0` |

Cuerpo, exactamente con estas claves en este orden y sin espacios (los reintentos y duplicados mandan los mismos bytes):

```json
{"id":"evt_Q3nV8sK1xZ7mP2bL9cR4tY6w","type":"payment.updated","data":{"payment_id":"pay_8fK2q9LmZx4TbV7nR1sYc3Ud","status":"approved","external_reference":"0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11"}}
```

- `id`: `evt_` seguido de 24 caracteres `[A-Za-z0-9]`, único por evento. Es la clave de idempotencia del receptor.
- `type`: siempre `payment.updated`.
- `data.status`: `approved` | `rejected` | `expired`.

### Verificar la firma

Sobre los bytes recibidos, antes de parsear:

```ts
import { createHmac, timingSafeEqual } from 'node:crypto';

const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
const valid = signature.length === expected.length
  && timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
```

Si no coincide, el receptor debe responder 401. No hay timestamp en la firma: un webhook capturado y reenviado tiene el mismo `id`, y el receptor lo descarta por idempotencia.

### Entrega y reintentos

- Éxito: cualquier 2xx en menos de 5 s. Cualquier otra respuesta, un timeout o un error de red es un fallo. Las redirecciones no se siguen.
- Calendario: el intento 1 sale al crearse el evento (más la demora del modo demorado); tras un fallo, el siguiente sale a los 10 s, luego a 1 min, luego a 5 min. Son 4 intentos en total (1 + 3 reintentos); si el cuarto falla, la entrega queda `failed` y no se reintenta más.
- Cada intento registra código de respuesta (o error), cantidad de intentos y próximo intento, visibles en el panel.

### Modos de prueba

| Variable | Efecto |
| --- | --- |
| `MOCKPAY_WEBHOOK_DUPLICATE=true` | Cada evento genera dos entregas independientes con el mismo cuerpo y la misma firma, programadas en el mismo instante, cada una con sus reintentos. |
| `MOCKPAY_WEBHOOK_DELAY_SECONDS=30` | El primer intento de cada entrega sale 30 s después de crearse el evento. Los reintentos cuentan desde cada fallo. |

## Panel

`GET /panel`: página HTML con los modos activos y dos tablas, las 100 filas más recientes de cada una:

- **Pagos**: id, creado, monto, moneda, estado, `external_reference`, vence.
- **Webhooks enviados**: id del evento, id del pago, estado notificado, estado de la entrega (`pending` | `succeeded` | `failed`), intentos, último código de respuesta (o error), último intento, próximo intento.

Protección (a confirmar con quien decide): HTTP Basic con usuario `admin` y `MOCKPAY_PANEL_PASSWORD`; si la variable está vacía, el panel queda abierto.

## Salud

`GET /health`: `200 { "status": "ok" }`, o `503 { "status": "unavailable" }` si su base no responde.
