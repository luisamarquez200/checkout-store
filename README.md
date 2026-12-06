# checkout-store

Tienda móvil que muestra un producto con su stock, cobra con tarjeta de crédito a través de una pasarela de pagos (modo sandbox) y actualiza la transacción, la entrega y el stock según el resultado del pago.

## Stack

| Capa          | Tecnología                                                      |
| ------------- | --------------------------------------------------------------- |
| Backend       | NestJS 11 + TypeScript 6 (strict), arquitectura hexagonal + ROP |
| Base de datos | DynamoDB (local con Docker: `amazon/dynamodb-local`)            |
| Frontend      | React 19 + Vite 8 + TypeScript + Redux Toolkit, SCSS Modules    |
| Tests         | Jest 30 en front y back, cobertura mínima de 80 %               |
| Infra         | AWS CDK: S3 + CloudFront, API Gateway + Lambda, DynamoDB, SSM   |
| CI/CD         | GitHub Actions (OIDC hacia AWS)                                 |
| Node          | 24 LTS (`.nvmrc`)                                               |

## Estructura del monorepo

```
apps/
  api/      API NestJS
  web/      SPA React
infra/      AWS CDK
docs/       diagramas, colección Postman, capturas de cobertura
.github/    workflows de CI/CD
```

Se usan npm workspaces: las dependencias se instalan una sola vez desde la raíz.

## Requisitos

- Node 24 (`nvm use`)
- Docker (para DynamoDB local)

## Ejecución local

```bash
nvm use
npm install

# Variables de entorno: copiar los ejemplos y completar los valores
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env

# DynamoDB local en http://localhost:8000, tablas y productos de ejemplo
npm run db:up
npm run db:setup
npm run seed

# API en http://localhost:3000/api/v1
npm run start:dev -w @checkout-store/api

# Web en http://localhost:5173
npm run dev -w @checkout-store/web
```

En `apps/api/.env` van la URL del sandbox de la pasarela y sus llaves (privada, pública, secreto de integridad y secreto de eventos). La API valida la configuración al arrancar y no levanta si falta alguna variable.

Para recibir el webhook en local, la pasarela necesita una URL pública: se puede exponer la API con un túnel (por ejemplo `ngrok http 3000`) y registrar `https://<túnel>/api/v1/webhooks/payments` como URL de eventos del sandbox. Sin webhook, el estado se resuelve igual por polling (`GET /transactions/:id`).

## Scripts principales

| Comando                 | Descripción                                     |
| ----------------------- | ----------------------------------------------- |
| `npm run lint`          | ESLint en todo el monorepo                      |
| `npm run format:check`  | Verifica el formato con Prettier                |
| `npm test`              | Tests de todos los paquetes                     |
| `npm run test:cov`      | Tests con cobertura (falla por debajo de 80 %)  |
| `npm run build`         | Build de todos los paquetes                     |
| `npm run db:up/db:down` | Levanta o detiene DynamoDB local                |
| `npm run db:setup`      | Crea las tablas en DynamoDB local (idempotente) |
| `npm run seed`          | Carga 4 productos de ejemplo (restablece stock) |

## Arquitectura

El backend sigue una **arquitectura hexagonal (Ports & Adapters)**. Las dependencias apuntan siempre hacia adentro: `infrastructure → application → domain`.

```
apps/api/src/
  app/                  AppModule y configuración HTTP (Helmet, CORS, prefijo, filtros, Swagger)
  config/               configuración validada con Zod al arrancar (único lugar con process.env)
  shared/
    result.ts           Result<T, E>, ok, err, map, andThen, combine
    domain-error.ts     códigos y errores tipados (unión discriminada por `type`)
    domain/             value objects compartidos: Money, Quantity
    ports/              IdGenerator, Clock
    infrastructure/     DynamoDB (repositorio base genérico), HTTP, logging
  modules/
    products/ customers/ deliveries/ transactions/
      index.ts          API pública del módulo (dominio + tokens)
      domain/           entidades, value objects y puertos (*.entity.ts, *.value-object.ts, *.port.ts)
      application/      casos de uso (*.use-case.ts): dependen solo de puertos
      infrastructure/   http/ (controllers, DTOs, mappers), persistence/ (repositorios, mappers), adaptadores
apps/api/test/
  builders/             aProduct().withStock(0).build(), aTransaction().approved().build(), ...
  fakes/                repositorios, pasarela y fulfillment en memoria que implementan los puertos
  support/              app de pruebas, reloj fijo, mock de DynamoDB
```

- **Dominio:** TypeScript puro. Entidades inmutables con fábricas (`Transaction.create`) y transiciones que protegen sus reglas (`transaction.finalize()` solo desde `PENDING`, devuelve `Result`). Los value objects (`Money`, `Quantity`, `Email`, `TransactionReference`, …) se crean con `create()` y validan al construirse.
- **Aplicación:** clases planas con un método `execute`. Reciben los puertos por constructor (tokens de Nest en `*.tokens.ts`), así que se prueban con fakes en memoria y no dependen del framework.
- **Infraestructura:** implementa los puertos y expone HTTP. Los datos externos (items de DynamoDB, respuestas y eventos de la pasarela) entran como `unknown` y se validan con Zod. Los mappers traducen item ⇄ entidad ⇄ DTO de respuesta: nunca se devuelve un item de BD ni una entidad por HTTP.

**Reglas que verifica el lint** (`npm run lint`):

- ESLint con tipos (`strictTypeChecked`): sin `any`, sin `no-unsafe-*`, sin `@ts-ignore`, sin aserciones de tipo y `switch` exhaustivos.
- Fronteras: `domain` no importa Nest, AWS, Zod, configuración, `application` ni `infrastructure`; `application` no importa infraestructura ni frameworks. Sin rutas `../` (se usan los alias `@app`, `@config`, `@modules`, `@shared`, `@test`).
- dependency-cruiser: sin dependencias circulares, un módulo usa a otro solo por su `index.ts`, `shared/` no depende de los módulos y el código de producción no importa ayudas de test.

### Railway Oriented Programming

Los casos de uso no lanzan excepciones por errores de negocio: devuelven `Promise<Result<T, E>>`, donde `E` es una unión de errores tipados. Cada paso retorna temprano si falla (`if (!r.ok) return r;`), y las validaciones acumulan todos los errores con `combine`.

| Error                   | HTTP |
| ----------------------- | ---- |
| `INVALID_INPUT`         | 400  |
| `NOT_FOUND`             | 404  |
| `OUT_OF_STOCK`          | 409  |
| `INVALID_STATE`         | 409  |
| `PAYMENT_GATEWAY_ERROR` | 502  |
| `INFRASTRUCTURE_ERROR`  | 500  |

### Casos de uso

| Caso de uso                   | Qué hace                                                                                                                                                                                                            |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ListProducts` / `GetProduct` | Catálogo con stock.                                                                                                                                                                                                 |
| `GetCustomer`                 | Datos del cliente (nunca se guardan datos de tarjeta).                                                                                                                                                              |
| `GetDelivery`                 | Estado de la entrega.                                                                                                                                                                                               |
| `CreateTransaction`           | Valida la entrada, verifica producto y stock, crea o reutiliza el cliente por email, **calcula los montos en el backend**, guarda la transacción `PENDING` y cobra en la pasarela.                                  |
| `GetTransactionStatus`        | Si la transacción sigue `PENDING`, consulta la pasarela y la finaliza si cambió.                                                                                                                                    |
| `ProcessPaymentEvent`         | Procesa el evento del webhook (con la firma ya verificada): busca por referencia, valida monto y moneda, y finaliza.                                                                                                |
| `FinalizeTransaction`         | Transición condicional `PENDING` → estado final. Solo quien gana esa transición cumple la orden (stock + entrega en una sola escritura atómica), así polling y webhook pueden llegar ambos sin descontar dos veces. |

### Reglas de negocio

- Montos en **centavos enteros** (COP). Total = precio × cantidad + tarifa base + tarifa de envío; las tarifas se cobran una vez por transacción.
- El stock solo se descuenta cuando la transacción queda `APPROVED`. Descontar stock (condición `stock >= cantidad`), crear la entrega y marcar la transacción como `FULFILLED` ocurren en un único `TransactWriteItems`: o pasa todo o no pasa nada, y el stock nunca queda negativo.
- Toda escritura sobre una transacción es condicional a su estado (`status = PENDING`), así una respuesta tardía de la pasarela nunca sobrescribe una transacción que el webhook ya finalizó.
- Si el pago se aprueba pero el stock se agotó en el intermedio, la transacción queda `APPROVED` con `fulfillmentStatus: OUT_OF_STOCK`, sin entrega, para gestionar el reembolso.
- Si la pasarela rechaza la solicitud, la transacción termina en `ERROR`. Si no responde (timeout), queda `PENDING` y el webhook la resuelve, porque el pago pudo haberse creado.
- Un evento de webhook cuyo monto o moneda no coincide con la transacción se rechaza (`INVALID_STATE`).

## Modelo de datos

Cuatro tablas DynamoDB en modo on-demand, con clave de partición `id` (UUID) y prefijo por entorno (`DYNAMODB_TABLE_PREFIX`).

| Tabla          | Atributos principales                                                                                                                                                                                                                              | Índices                          |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `products`     | `name`, `description`, `priceInCents`, `currency`, `stock`, `imageUrl`                                                                                                                                                                             | —                                |
| `customers`    | `fullName`, `email` (normalizado), `phone`, `createdAt`                                                                                                                                                                                            | GSI `by-email` (`email`)         |
| `transactions` | `reference`, `productId`, `customerId`, `quantity`, `amounts` (producto, tarifa base, envío, total), `currency`, `status`, `card` (marca y últimos 4), `deliveryAddress`, `externalId`, `statusMessage`, `fulfillmentStatus`, `deliveryId`, fechas | GSI `by-reference` (`reference`) |
| `deliveries`   | `transactionId`, `customerId`, `productId`, `quantity`, `address`, `status`, `createdAt`                                                                                                                                                           | —                                |

- No se guarda número de tarjeta ni CVC en ninguna tabla: solo el token de un uso (que no se persiste), la marca y los últimos 4 dígitos.
- El webhook busca la transacción por `reference`, por eso existe el GSI `by-reference`. No se creó un índice por `externalId` porque ningún flujo lo consulta.

## API

Prefijo `/api/v1`. Documentación interactiva en **`/api/docs`** (Swagger) y colección Postman en [`docs/checkout-store.postman_collection.json`](docs/checkout-store.postman_collection.json).

| Método | Ruta                          | Descripción                                                                                  |
| ------ | ----------------------------- | -------------------------------------------------------------------------------------------- |
| GET    | `/health`                     | Estado de la API                                                                             |
| GET    | `/products`                   | Lista de productos con stock                                                                 |
| GET    | `/products/:id`               | Detalle de producto                                                                          |
| GET    | `/payments/acceptance-tokens` | Contratos prefirmados que el cliente acepta antes de pagar                                   |
| POST   | `/transactions`               | Crea el cliente (si no existe), la transacción `PENDING` y cobra en la pasarela (10 req/min) |
| GET    | `/transactions/:id`           | Estado; si sigue `PENDING` consulta la pasarela y finaliza si cambió                         |
| GET    | `/customers/:id`              | Datos del cliente                                                                            |
| GET    | `/deliveries/:id`             | Estado de la entrega                                                                         |
| POST   | `/webhooks/payments`          | Eventos de la pasarela; valida el checksum antes de procesar                                 |

Todos los errores tienen la forma `{ statusCode, error, message }`. Los DTOs rechazan campos no declarados, así que enviar montos o datos de tarjeta al backend responde 400.

**Seguridad:** Helmet, CORS restringido a `CORS_ORIGIN`, rate limiting en `POST /transactions`, logs JSON (pino) que ocultan headers de autenticación y cuerpos de petición, y errores de infraestructura o de la pasarela que nunca exponen detalles internos.

**Trazabilidad:** cada respuesta lleva el header `x-correlation-id` (se reutiliza el que envía el cliente si es válido) y todos los logs de esa petición incluyen el mismo `correlationId`.

## Cobertura de tests

| Paquete | Statements | Branches | Functions | Lines   |
| ------- | ---------- | -------- | --------- | ------- |
| api     | 99.55 %    | 98.63 %  | 99.5 %    | 99.79 % |
| web     | 100 %      | 100 %    | 100 %     | 100 %   |

API: 290 tests (dominio, casos de uso con fakes en memoria, adaptadores con mocks de DynamoDB y HTTP, y e2e ligeros con Nest real). Las ramas sin cubrir son comprobaciones defensivas inalcanzables (transiciones ya garantizadas y el `assertNever` del mapeo de errores).

_Se actualiza al cerrar cada fase._

## Despliegue

_Pendiente (fase 5): AWS CDK y GitHub Actions con OIDC._
