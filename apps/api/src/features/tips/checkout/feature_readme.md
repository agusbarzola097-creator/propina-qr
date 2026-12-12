# tips/checkout

Crear una propina y su pago, y devolver su estado a la pantalla de resultado.

## Interfaz expuesta

- `createCheckout({ db, provider })`: plugin con `POST /v1/tips` y `GET /v1/tips/{tipId}` (`docs/contracts/bff-api.md`, `bff-public.md`).

## Flujo de `POST /v1/tips`

Ruta (esquema Zod de header, cuerpo y respuesta) -> `TipsController` -> `CreateTipUseCase`, en el orden del contrato:

1. Personal activo por `publicCode` (404 `STAFF_NOT_FOUND`, `TipStaffRepository`) y rango del monto (422 `AMOUNT_OUT_OF_RANGE`, `ensureTipAmountInRange`, `tip-amount.rule.ts`).
2. Busca la propina por `Idempotency-Key` (`TipRepository`). Otra huella (`fingerprintTipRequest`, `tip-request-fingerprint.rule.ts`, SHA-256 de `publicCode`, monto, `message` y `payerName` normalizados): 422 `IDEMPOTENCY_KEY_REUSED`. Con `checkoutUrl`: devuelve esa propina. `pending` sin checkout: sigue en el paso 4. Final sin checkout: 409 `TIP_NOT_PAYABLE`.
3. Inserta `pending` (`ON CONFLICT (idempotency_key) DO NOTHING`; si perdió la carrera, relee la ganadora).
4. Crea el pago en mock-pay (`PaymentProviderRepository`, cliente HTTP con timeout de 5 s, sin reintento, `Idempotency-Key: tip-{tipId}`). Cualquier falla: 502 `PAYMENT_PROVIDER_UNAVAILABLE`, y la propina queda `pending` sin pago. No hay transacción abierta durante la llamada.
5. Guarda `provider_payment_id` y `checkout_url` con un `UPDATE` condicional (`status = 'pending'` y sin otro `provider_payment_id`). Si no actualiza ninguna fila (la conciliación la venció mientras mock-pay respondía): 409 `TIP_NOT_PAYABLE`.

`description` se corta a 200 puntos de código (un emoji no se parte), el máximo de mock-pay. En el primer intento, `return_url` y `notification_url` salen de la configuración (`ProviderCallbackUrls`); en los reintentos, de lo guardado en la propina.

`GET /v1/tips/{tipId}` no devuelve `message` ni `payerName`. El local es el de la propina, no el actual de la persona.

Reintentos: la propina guarda lo que se mandó a mock-pay en el primer intento (`description`, `notification_url`, base de `return_url`) y los reintentos con la misma `Idempotency-Key` lo reenvían tal cual. Las propinas anteriores a la migración `0001` reconstruyen con los datos actuales.
