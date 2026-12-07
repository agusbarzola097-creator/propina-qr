# 0006. Tests de repositorios y rutas con PGlite

Estado: aceptada.

## Contexto

Los repositorios y las rutas de la api se prueban contra Postgres, no contra dobles: las restricciones `CHECK`, los índices parciales, las zonas horarias y el `ON CONFLICT` son parte del comportamiento. En la máquina de desarrollo no hay Docker ni un Postgres local, y el presupuesto de minutos de CI es acotado, así que sumar un servicio de base a cada corrida o levantar contenedores en cada push tiene costo.

## Decisión

Producción usa `pg` (node-postgres) con Drizzle. Las migraciones las genera `drizzle-kit`, se commitean en `apps/api/drizzle/` y se aplican al arrancar el proceso, antes de `listen`; el seed corre después si `admin_users` está vacía.

Los tests de repositorios y de rutas (`inject`) corren contra **PGlite** (`@electric-sql/pglite` con `drizzle-orm/pglite`), un Postgres real compilado a WASM que corre dentro del proceso de vitest. Aplica **las mismas migraciones** que producción. La instancia de Drizzle se inyecta: los repositorios dependen de `PgDatabase`, la clase base común, así que no saben qué driver tienen debajo.

## Alternativas descartadas

- **Docker o Testcontainers**: la mayor fidelidad (el mismo binario y el mismo driver), pero no hay Docker en la máquina de desarrollo y cada corrida de CI paga el arranque del contenedor.
- **Servicio Postgres en el CI únicamente**: fiel, pero los tests solo correrían en CI, sin el ciclo local.
- **Binarios de `embedded-postgres`**: Postgres nativo sin Docker, pero descarga un binario por plataforma, necesita un puerto y un directorio de datos y complica el arranque en Windows y en CI.

## Consecuencias

- Paridad de motor: SQL, restricciones, índices parciales, `ON CONFLICT`, `AT TIME ZONE` y tipos son los de Postgres. Los tests de migraciones, de repositorios y de rutas corren sin servicios externos, en segundos.
- **Lo que no cubre**: lo específico del driver `pg` (el pool, la conversión de tipos como `bigint` a string, los errores del driver, las transacciones con varias conexiones, los timeouts) y la concurrencia real entre conexiones, como los leases con `FOR UPDATE SKIP LOCKED` de la conciliación. PGlite es de una sola conexión.
- Dos puntos de mitigación: las sumas en `bigint` se convierten de forma explícita (`mapWith(Number)`), para que el resultado no dependa del driver, y las escrituras que dependen de una carrera se escriben como una sentencia condicional (`ON CONFLICT DO NOTHING`, `UPDATE ... WHERE status = 'pending'`), no como lectura y escritura.
- El primer arranque real, con `docker compose up` y luego el primer deploy, es donde se ejercita el driver `pg`. Hasta entonces es un riesgo conocido, y el chequeo de ese arranque (migraciones, seed, `/health`) es parte de la entrega.
