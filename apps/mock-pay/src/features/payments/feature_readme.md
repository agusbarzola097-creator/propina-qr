# payments

El ciclo de vida de un pago de mock-pay: crearlo (idempotente), consultarlo, confirmarlo y vencerlo. Contrato: `docs/contracts/mock-pay.md`.

- **Rutas** (`api/`, Bearer API key en tiempo constante): `POST /v1/payments` (con `Idempotency-Key`; el replay devuelve el mismo pago y `Idempotent-Replayed: true`, otro cuerpo da 422) y `GET /v1/payments/{id}`.
- **Interfaz expuesta** (`create-payments.ts`): `plugin` (las rutas), y los casos de uso `getPayment`, `confirmPayment` (lo usa `checkout`) y `expirePayments` (lo corre `app.ts` cada 30 s).
- **Flujo**: `CreatePaymentUseCase` calcula la huella del cuerpo y llama a `createIfAbsent` (`INSERT ... ON CONFLICT DO NOTHING` sobre `idempotency_key`): dos requests simultáneos crean un solo pago. `ConfirmPaymentUseCase` y `ExpirePaymentsUseCase` pasan el pago de `pending` a un estado final con `UPDATE ... WHERE status = 'pending'`, y en esa misma transacción escriben el evento y sus entregas (`webhook_events`, `webhook_deliveries`); el cuerpo del evento se arma en `domain/entities/payment-notification.entity.ts`, con las claves en el orden del contrato. El vencimiento reclama filas con `FOR UPDATE SKIP LOCKED`.
- Las tablas están en `core/database/schema.ts`, porque las tres comparten una sola base, un solo juego de migraciones y claves foráneas entre sí.
