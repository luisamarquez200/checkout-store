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
  shared/
    result.ts           Result<T, E>, ok, err, map, andThen, combine
    domain-error.ts     errores tipados (unión discriminada por `type`)
    validation.ts       validadores puros de campos
    ports/              IdGenerator, Clock
  modules/
    products/ customers/ deliveries/ transactions/
      domain/           entidades, reglas puras y puertos (interfaces)
      application/      casos de uso: dependen solo de puertos
      infrastructure/   adaptadores HTTP, DynamoDB y pasarela (fase 2)
```

- **Dominio:** TypeScript puro, sin Nest, AWS ni HTTP. Contiene entidades, validaciones, cálculo de montos y transiciones de estado.
- **Aplicación:** clases planas con un método `execute`. Reciben los puertos por constructor, así que se prueban con mocks y no dependen del framework.
- **Infraestructura:** implementa los puertos (DynamoDB, pasarela de pagos) y expone HTTP. Los controllers solo validan el DTO, llaman al caso de uso y traducen el `Result` a HTTP.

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

| Método | Ruta                 | Descripción                                                                                  |
| ------ | -------------------- | -------------------------------------------------------------------------------------------- |
| GET    | `/health`            | Estado de la API                                                                             |
| GET    | `/products`          | Lista de productos con stock                                                                 |
| GET    | `/products/:id`      | Detalle de producto                                                                          |
| POST   | `/transactions`      | Crea el cliente (si no existe), la transacción `PENDING` y cobra en la pasarela (10 req/min) |
| GET    | `/transactions/:id`  | Estado; si sigue `PENDING` consulta la pasarela y finaliza si cambió                         |
| GET    | `/customers/:id`     | Datos del cliente                                                                            |
| GET    | `/deliveries/:id`    | Estado de la entrega                                                                         |
| POST   | `/webhooks/payments` | Eventos de la pasarela; valida el checksum antes de procesar                                 |

Todos los errores tienen la forma `{ statusCode, error, message }`. Los DTOs rechazan campos no declarados, así que enviar montos o datos de tarjeta al backend responde 400.

**Seguridad:** Helmet, CORS restringido a `CORS_ORIGIN`, rate limiting en `POST /transactions`, logs JSON (pino) que ocultan headers de autenticación y cuerpos de petición, y errores de infraestructura o de la pasarela que nunca exponen detalles internos.

## Cobertura de tests

| Paquete | Statements | Branches | Functions | Lines |
| ------- | ---------- | -------- | --------- | ----- |
| api     | 100 %      | 100 %    | 100 %     | 100 % |
| web     | 100 %      | 100 %    | 100 %     | 100 % |

API: 247 tests (unitarios de dominio y casos de uso, adaptadores con mocks de DynamoDB y HTTP, y e2e ligeros de controllers con Nest real).

_Se actualiza al cerrar cada fase._

## Despliegue

_Pendiente (fase 5): AWS CDK y GitHub Actions con OIDC._
