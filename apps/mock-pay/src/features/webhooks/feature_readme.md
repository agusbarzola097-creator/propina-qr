# webhooks

Entrega de los webhooks `payment.updated` de mock-pay. Los eventos y las entregas los crea `payments` en la transacción del cambio de estado; esta feature los envía.

- **Interfaz expuesta** (`create-webhooks.ts`): `dispatchWebhooks`, el caso de uso que `app.ts` corre cada 2 s.
- **Flujo**: `DispatchWebhooksUseCase` reclama entregas `pending` vencidas con un lease de 30 s (`FOR UPDATE SKIP LOCKED`), firma el cuerpo guardado (HMAC-SHA256 hex con `MOCKPAY_WEBHOOK_SECRET`), lo envía por `fetch` (timeout 5 s, sin seguir redirecciones) y registra código o error, intentos y próximo intento. Un 2xx cierra la entrega; el calendario (`domain/delivery-retry.entity.ts`) es +10 s, +1 min, +5 min y a los 4 intentos queda `failed`. Si un registro falla, el lease vence y la entrega se reclama de nuevo (al menos una vez; el receptor deduplica por `id` de evento).
- `verifySignature` (`domain/webhook-signature.value-object.ts`) es el lado del receptor, con comparación en tiempo constante; lo usan los tests.
- Los modos duplicado y demora se aplican al crear las entregas (`payments`), no acá.
