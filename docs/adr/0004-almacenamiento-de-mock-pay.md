# 0004. Almacenamiento de mock-pay

Estado: aceptada. En Railway, la base pasó a Neon (ADR 0007): sigue siendo una base propia de mock-pay, `mockpay`, pero hoy con el mismo dueño que la de la api.

## Contexto

mock-pay hace de tercero: almacenamiento propio, ningún código de dominio compartido con la api. Necesita persistir pagos, claves de idempotencia, eventos y entregas de webhooks con sus reintentos, todo lo cual tiene que sobrevivir a un redeploy, porque sin eso se pierden reintentos y la conciliación no encuentra los pagos. También importa el costo: Railway cobra por uso, y cada base es un servicio más.

## Decisión

Un **segundo Postgres en Railway** (`Postgres-MockPay`), usado solo por mock-pay, con su propio esquema Drizzle y sus propias migraciones. En local, una segunda base (`mockpay`) con su propio usuario dentro del mismo contenedor de Postgres de compose.

## Alternativas descartadas

- **Otra base u otro esquema en el mismo Postgres de la api**: es lo más barato, pero el plugin de Railway trae un solo superusuario. mock-pay usaría las mismas credenciales que pueden leer la base de la api, y un usuario restringido habría que crearlo a mano con SQL, fuera de la configuración del proyecto. Contradice la premisa de tercero.
- **SQLite en un volumen**: aísla bien y no agrega un servicio de base, pero suma otro driver y otro dialecto, un módulo nativo en el build, y un volumen que fija una réplica y corta el servicio durante cada deploy.
- **En memoria**: un redeploy borraría pagos y entregas pendientes, y con ellos los reintentos y la conciliación.

## Consecuencias

- Un servicio de base más en la factura de Railway. Es el costo de una base inactiva casi todo el tiempo.
- Dos conjuntos de migraciones y dos `DATABASE_URL`, cada uno en su servicio.
- La separación se ve en la topología: la api no tiene credenciales para la base de mock-pay ni al revés.
- En local se resignan credenciales separadas por instancia a cambio de levantar un solo contenedor; los usuarios separados mantienen el aislamiento.
