# mock-pay-webhook

`POST /webhooks/mock-pay`: la llama mock-pay, no un frontend. Comportamiento: `docs/contracts/bff-api.md`, `POST /webhooks/mock-pay`.

- Interfaz expuesta: `createMockPayWebhook(upstream)`.
- Flujo: un parser de `application/json` propio del plugin entrega el cuerpo como bytes (máx. 64 KB, sin parsearlo); el puerto `WebhookForwardRepository` lo reenvía a la api con `Content-Type` y `X-MockPay-Signature` tal como llegaron, más `X-Internal-Token` y `X-Request-Id`, y la ruta devuelve estado y cuerpo de la api sin traducirlos. Si la api no responde en 5 s: 502 `UPSTREAM_UNAVAILABLE`.
- Sin esquema de cuerpo, sin rate limit y sin CORS, a propósito: verificar la firma y validar el cuerpo es de la api. Es la única ruta del bff cuyo cuerpo no se parsea.
