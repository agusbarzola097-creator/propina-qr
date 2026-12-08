# tips/settlement

Cerrar el pago de una propina: el webhook de mock-pay y la conciliación de las que quedaron `pending`. `approved` solo sale de acá, del webhook válido o de `GET /v1/payments/{id}`; nunca de la URL de retorno.

## Interfaz expuesta

- `createSettlement({ db, provider, webhookSecret, reconciliation })`: plugin con `POST /webhooks/mock-pay` y la tarea de conciliación (arranca en `onReady`, se detiene en `onClose` esperando la corrida en curso).

## Webhook

Orden del contrato (`docs/contracts/bff-api.md`): token interno (hook global) -> firma -> esquema -> propina -> transacción.

- La ruta lee el cuerpo como `Buffer`: el parser está registrado dentro del plugin de la ruta y no afecta a ninguna otra. El HMAC-SHA256 se calcula sobre esos bytes (`webhook-signature.ts`, la firma debe ser 64 dígitos hexadecimales, si no se rechaza antes de comparar, y `timingSafeEqual` compara buffers de igual largo; 401 `INVALID_SIGNATURE`). Recién después se parsea (`webhook.schema.ts`, 400 `INVALID_PAYLOAD`). Por eso la ruta no tiene esquema de cuerpo.
- `ReceivePaymentWebhookUseCase`: propina por `external_reference` (404 `TIP_NOT_FOUND`); otro `provider_payment_id` (409 `PAYMENT_MISMATCH`, se loguea error); luego `recordPaymentEvent`.
- `TipSettlementRepository.recordPaymentEvent`: en una transacción inserta el evento (`ON CONFLICT (provider_event_id) DO NOTHING`; repetido: `duplicate`, 204 sin tocar nada) y aplica la transición con `UPDATE ... WHERE status = 'pending'`. Un estado final previo deja el evento guardado y la propina igual. Si la propina no tenía `provider_payment_id`, lo completa.
- Nada de esto loguea la firma, el secreto ni el cuerpo; el logger ya redacta `x-mockpay-signature`.

## Conciliación

`ReconcilePendingTipsUseCase`, cada `intervalMs` (60 s) vía `core/scheduler`, sin solaparse dentro del proceso.

- `claimForReconciliation`: un solo `UPDATE ... WHERE id IN (SELECT ... FOR UPDATE SKIP LOCKED LIMIT n)` toma las `pending` con `created_at` de más de `thresholdMs` (15 min) y `next_reconcile_at` vencido, ordenadas por `next_reconcile_at` (las nunca reclamadas primero) y luego `created_at`, para que una propina cuya consulta falla siempre pase al final y no ocupe cada lote; les pone el lease (`leaseMs`, por defecto 500 s, más que lote × timeout) en `next_reconcile_at`. Dos instancias nunca reciben la misma propina. El lease corre aunque la consulta falle: el reintento es la corrida que sigue a su vencimiento.
- Sin `provider_payment_id`: pasa a `expired` (`expireWithoutPayment`, condicional). Con pago: `GET /v1/payments/{id}`; si el estado es final, `recordPaymentEvent` con `provider_event_id = reconcile:{paymentId}:{status}` y tipo `reconciliation`, la misma transición que el webhook; si sigue `pending`, espera al próximo lease.
- Una propina que falla se loguea y no frena a las otras.
