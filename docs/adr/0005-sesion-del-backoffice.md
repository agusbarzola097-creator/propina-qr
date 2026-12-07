# 0005. Sesión del backoffice

Estado: aceptada.

## Contexto

El backoffice necesita una sesión. El enunciado sugiere una cookie HttpOnly manejada por el bff, y el bff no tiene base de datos. Los frontends y el bff tienen subdominios distintos de `up.railway.app`, que está en la Public Suffix List: para el navegador cada subdominio es un sitio distinto, así que no hay un dominio padre donde compartir una cookie. Una cookie del bff leída desde el backoffice sería una cookie de terceros: Safari las bloquea por defecto y otros navegadores las restringen o las particionan.

## Decisión

- **Cookie firmada sin estado.** Al hacer login, el bff verifica las credenciales con la api y emite `pq_session`: `{ sub, email, role, exp }` firmado con HMAC-SHA256 (`@fastify/cookie`, `SESSION_SECRET`), `HttpOnly; Secure; SameSite=Lax`, vencimiento absoluto a las 8 h. Verificarla no hace ninguna llamada de red.
- **Proxy same-origin.** Cada frontend expone `/api/*` en su propio origen y lo reenvía al bff por la red privada, con un Route Handler que lee la URL del bff en tiempo de ejecución. El navegador ve la cookie como de primera parte del dominio del backoffice.

Detalle en `architecture.md` (Llamadas desde el navegador y sesión) y `contracts/bff-public.md` (Sesión).

## Alternativas descartadas

- **Sesiones guardadas**: en el bff no hay dónde, salvo memoria, que se pierde en cada deploy. En la api, cada request del backoffice sumaría una llamada para validar la sesión. En Redis, un servicio más fuera del alcance.
- **JWT en `localStorage` con header `Authorization`**: cualquier XSS se lo lleva, y el enunciado sugiere HttpOnly.
- **Cookie de terceros (`SameSite=None; Secure`) con CORS y credenciales**: se rompe en Safari y depende de la política de cookies de cada navegador.
- **Dominio propio con subdominios bajo un mismo padre**: permitiría una cookie del dominio padre sin proxy, pero exige comprar y configurar un dominio. Es el camino si el producto sigue.
- **`rewrites()` de `next.config` como proxy**: Next fija los destinos al compilar, y la URL del bff tiene que leerse en tiempo de ejecución.

## Consecuencias

- No hay revocación del lado del servidor. Logout borra la cookie del navegador, pero una copia robada sirve hasta que vence. Lo mitigan el vencimiento corto y la rotación de `SESSION_SECRET`, que cierra todas las sesiones.
- Desactivar un admin no corta su sesión antes de las 8 h (no hay baja de admins en el alcance).
- Cada request del navegador da un salto más (frontend → bff). El rate limit necesita la IP real, que llega por `X-Forwarded-For` y `TRUST_PROXY_HOPS`.
- Con el proxy ningún navegador hace llamadas cross-origin al bff; el CORS del bff queda como restricción para cualquier otro origen.
- tip-web usa el mismo proxy aunque no tenga sesión, para que haya un solo mecanismo.
