# checkout

Las páginas HTML que ve quien paga: `GET /checkout/{id}` y `POST /checkout/{id}/confirm`. Sin autenticación: el id del pago es el secreto.

- **Interfaz expuesta** (`create-checkout.ts`): el plugin con las dos rutas. Recibe `getPayment` y `confirmPayment` de `payments`.
- **Flujo**: `ViewCheckoutUseCase` y `ConfirmCheckoutUseCase` hablan con el puerto `CheckoutPayments`; `data/` lo implementa sobre los casos de uso de `payments`, así esta feature no conoce su base. Confirmar siempre redirige (303) a `return_url?payment_id=...`, haya cambiado algo o no. Un pago `pending` vencido se muestra como vencido aunque el barrido todavía no pasó (la regla es `isLapsed`, de `payments`). Un id demasiado largo para existir da la misma página 404.
- **Las páginas** se escriben en `api/views/` con la plantilla `html` de `shared/ui` (escapa todo lo interpolado) y el layout y los estilos de `shared/ui/page-layout.ts`: el aspecto cambia ahí, sin tocar rutas ni casos de uso. Los errores de esta feature son páginas HTML, no el sobre JSON de `/v1`.
