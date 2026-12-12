# Modelo de datos

Tablas de las dos bases, en PostgreSQL con Drizzle. Columnas en snake_case; las entidades del enunciado en camelCase corresponden a estas columnas. Qué feature escribe cada tabla: `../architecture.md`, Features por servicio.

Convenciones de las dos bases: ids UUID con `gen_random_uuid()` salvo donde se indica; todo `timestamptz`; montos `integer` en centavos (el máximo admitido entra holgado en 32 bits; las sumas se hacen en `bigint`); los estados son `text` con `CHECK`, no tipos `enum` de Postgres, para que agregar un valor sea una migración simple.

## Base de la api

### `restaurants`

| Columna | Tipo | Reglas |
| --- | --- | --- |
| `id` | uuid | PK |
| `name` | text | not null |
| `address` | text | not null |
| `created_at` | timestamptz | not null, default `now()` |
| `updated_at` | timestamptz | not null, default `now()` |

### `staff`

| Columna | Tipo | Reglas |
| --- | --- | --- |
| `id` | uuid | PK |
| `restaurant_id` | uuid | not null, FK `restaurants`, `ON DELETE RESTRICT` |
| `display_name` | text | not null |
| `avatar_url` | text | null |
| `public_code` | text | not null, **único**. 10 caracteres de base32 de Crockford, aleatorios (unos 50 bits); se reintenta si choca. No cambia nunca. |
| `active` | boolean | not null, default `true` |
| `created_at`, `updated_at` | timestamptz | not null, default `now()` |

Índice: `(restaurant_id)`.

### `tips`

| Columna | Tipo | Reglas |
| --- | --- | --- |
| `id` | uuid | PK. Es el `tipId` público y el `external_reference` en mock-pay. |
| `staff_id` | uuid | not null, FK `staff`, `ON DELETE RESTRICT` |
| `restaurant_id` | uuid | not null, FK `restaurants`, `ON DELETE RESTRICT`. El local de la persona al crear la propina; filtros y resumen por local usan este. |
| `amount_cents` | integer | not null, `CHECK (amount_cents > 0)`. El rango de negocio lo valida el dominio, no la base. |
| `currency` | char(3) | not null, `CHECK (currency = 'ARS')` |
| `message` | varchar(140) | null |
| `payer_name` | varchar(60) | null |
| `status` | text | not null, default `'pending'`, `CHECK (status IN ('pending','approved','rejected','expired'))` |
| `provider_payment_id` | text | null, **único** |
| `checkout_url` | text | null |
| `idempotency_key` | text | not null, **único**. La `Idempotency-Key` de tip-web. |
| `request_fingerprint` | text | not null. SHA-256 hex del cuerpo normalizado. |
| `provider_description`, `provider_notification_url`, `provider_return_base_url` | text | null. Lo que el primer intento mandó a mock-pay (`description`, `notification_url` y la base de `return_url`). Los reintentos con la misma clave lo reenvían igual, porque mock-pay lo incluye en la huella; así un cambio de nombre, de local o de configuración entre intentos no da 422. Se escriben juntas; null solo en propinas anteriores a la migración `0001`, que reconstruyen con los datos de ese momento. |
| `next_reconcile_at` | timestamptz | null. Lease de la conciliación. |
| `created_at`, `updated_at` | timestamptz | not null, default `now()` |
| `paid_at` | timestamptz | null. `CHECK ((status = 'approved') = (paid_at IS NOT NULL))` |

Índices:

| Índice | Para |
| --- | --- |
| `(created_at DESC, id DESC)` | Listado sin filtros. |
| `(staff_id, created_at DESC)` | Filtro por mozo/a. |
| `(restaurant_id, created_at DESC)` | Filtro por local. |
| `(paid_at) WHERE status = 'approved'` | Resumen del período. |
| `(created_at) WHERE status = 'pending'` | Conciliación. |

### `payment_events`

| Columna | Tipo | Reglas |
| --- | --- | --- |
| `id` | uuid | PK |
| `provider_event_id` | text | not null, **único**. El `id` del webhook (`evt_...`), o `reconcile:{paymentId}:{status}` si lo registró la conciliación. |
| `tip_id` | uuid | not null, FK `tips`, `ON DELETE RESTRICT` |
| `type` | text | not null, `CHECK (type IN ('payment.updated','reconciliation'))` |
| `payload` | jsonb | not null. El cuerpo del webhook, o el pago que devolvió `GET /v1/payments/{id}`. |
| `received_at` | timestamptz | not null, default `now()` |

Índice: `(tip_id)`.

### `admin_users`

| Columna | Tipo | Reglas |
| --- | --- | --- |
| `id` | uuid | PK |
| `email` | text | not null, **único**, guardado en minúsculas y sin espacios |
| `password_hash` | text | not null. argon2id (`@node-rs/argon2`), formato PHC. |
| `role` | text | not null, default `'admin'`, `CHECK (role IN ('admin'))` |
| `created_at` | timestamptz | not null, default `now()` |

### Seed

Corre al arrancar la api solo si `admin_users` está vacía: un admin (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`), dos locales y cuatro personas activas, dos por local, con `public_code` fijos para que el QR de ejemplo de la entrega no cambie entre deploys.

## Base de mock-pay

Independiente de la anterior: otra base, otro esquema Drizzle, otras migraciones (ADR 0004).

### `payments`

| Columna | Tipo | Reglas |
| --- | --- | --- |
| `id` | text | PK, `pay_` + 24 `[A-Za-z0-9]` |
| `amount` | integer | not null, `CHECK (amount > 0)` |
| `currency` | char(3) | not null |
| `description` | text | not null |
| `external_reference` | text | not null |
| `notification_url` | text | not null |
| `return_url` | text | not null |
| `status` | text | not null, default `'pending'`, `CHECK (status IN ('pending','approved','rejected','expired'))` |
| `idempotency_key` | text | not null, **único** |
| `request_fingerprint` | text | not null. SHA-256 hex del cuerpo normalizado. |
| `created_at`, `updated_at` | timestamptz | not null, default `now()` |
| `expires_at` | timestamptz | not null |
| `finalized_at` | timestamptz | null; se completa al pasar a un estado final |

Índices: `(expires_at) WHERE status = 'pending'` para el vencimiento; `(created_at DESC)` para el panel.

### `webhook_events`

| Columna | Tipo | Reglas |
| --- | --- | --- |
| `id` | text | PK, `evt_` + 24 `[A-Za-z0-9]` |
| `payment_id` | text | not null, FK `payments` |
| `type` | text | not null (`payment.updated`) |
| `body` | text | not null. Los bytes exactos que se firman y envían. |
| `created_at` | timestamptz | not null, default `now()` |

### `webhook_deliveries`

| Columna | Tipo | Reglas |
| --- | --- | --- |
| `id` | uuid | PK |
| `event_id` | text | not null, FK `webhook_events`. Dos filas por evento en el modo duplicado. |
| `status` | text | not null, default `'pending'`, `CHECK (status IN ('pending','succeeded','failed'))` |
| `attempts` | integer | not null, default 0 |
| `next_attempt_at` | timestamptz | not null |
| `locked_until` | timestamptz | null. Lease del despachador. |
| `last_status_code` | integer | null |
| `last_error` | text | null (timeout, error de red) |
| `last_attempt_at` | timestamptz | null |
| `created_at` | timestamptz | not null, default `now()` |

Índices: `(next_attempt_at) WHERE status = 'pending'` para el despachador; `(created_at DESC)` para el panel.
