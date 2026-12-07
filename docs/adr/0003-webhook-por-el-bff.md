# 0003. El webhook entra por el BFF

Estado: aceptada.

## Contexto

La api no debe ser alcanzable desde internet salvo el webhook de mock-pay. En Railway un dominio público expone el servicio entero: no se puede publicar una sola ruta. El enunciado admite que el webhook entre por el bff y se reenvíe por la red privada.

## Decisión

- mock-pay notifica a `POST https://<bff>/webhooks/mock-pay`.
- El bff no parsea ni verifica: reenvía los bytes del cuerpo y el header `X-MockPay-Signature` sin tocarlos a `POST /webhooks/mock-pay` de la api por la red privada, agrega `X-Internal-Token`, y devuelve a mock-pay el estado y el cuerpo de la api tal cual.
- La api verifica la firma HMAC sobre esos bytes, en tiempo constante, y aplica la idempotencia.
- La api no tiene dominio público. Además de la red privada, toda llamada del bff lleva `X-Internal-Token`.

Detalle exacto en `contracts/bff-api.md`.

## Alternativas descartadas

- **Dominio público para la api con todo cerrado salvo el webhook**: toda la api quedaría en internet y lo único entre un atacante y las rutas internas sería un filtro en el código.
- **El bff verifica la firma y le pasa a la api un evento ya parseado**: el bff tendría que guardar el secreto del webhook y decidir qué pago es válido, que es lógica de pagos. La api terminaría confiando en lo que el bff dice, sin poder verificarlo.
- **Un servicio aparte que reciba webhooks**: un servicio más para hacer lo mismo que el bff.

## Consecuencias

- La ruta del webhook en el bff es la única sin esquema de cuerpo; tiene que leer bytes crudos, porque parsear y volver a serializar el JSON invalidaría la firma.
- Si el bff cae, los webhooks fallan; los reintentos de mock-pay y la conciliación lo cubren.
- Como el bff devuelve tal cual los estados de la api (401, 404, 2xx), los reintentos de mock-pay siguen la respuesta real.
- El secreto del webhook vive solo en mock-pay y en la api.
- El token interno es un secreto más que rotar en dos servicios; es una variable compartida del proyecto.
