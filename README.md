# checkout-store

Tienda móvil que muestra un producto con su stock, cobra con tarjeta de crédito a través de una pasarela de pagos (modo sandbox) y actualiza la transacción, la entrega y el stock según el resultado del pago.

**Demo:** https://dkzma7qhruc37.cloudfront.net · API en [`/api/v1`](https://dkzma7qhruc37.cloudfront.net/api/v1/products) · Swagger en [`/api/docs`](https://dkzma7qhruc37.cloudfront.net/api/docs)

Para probar el pago se usan las tarjetas de prueba del sandbox: `4242 4242 4242 4242` (aprobada) o `4111 1111 1111 1111` (rechazada), con cualquier fecha futura y cualquier CVC de 3 dígitos.

| Documento                                         | Contenido                                                         |
| ------------------------------------------------- | ----------------------------------------------------------------- |
| [Checklist e2e](docs/e2e/README.md)               | Escenarios probados a mano y capturas del flujo (móvil y desktop) |
| [Colección Postman](docs/)                        | Colección y environments local y AWS                              |
| [Limitaciones conocidas](#limitaciones-conocidas) | Lo que no resuelve esta versión y cómo se haría en producción     |

## Capturas

| Catálogo (1440 px)                                       | Resumen (375 px)                                                         | Pago aprobado (375 px)                                   |
| -------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------- |
| ![Catálogo en desktop](docs/e2e/desktop-1-productos.png) | ![Resumen con términos aceptados](docs/e2e/movil-4-resumen-terminos.png) | ![Pago aprobado en móvil](docs/e2e/movil-5-aprobado.png) |

El flujo completo en móvil y desktop, incluido el pago rechazado, está en [`docs/e2e/`](docs/e2e/README.md#capturas).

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
docs/       colección y environments de Postman, checklist e2e con capturas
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

El estado final del pago se resuelve por polling (`GET /transactions/:id`). El webhook (`POST /webhooks/payments`) está implementado, pero no se registra ninguna URL de eventos en el panel del sandbox porque la cuenta es compartida: se prueba con eventos firmados simulados en los tests de integración.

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
| `GetTransactionStatus`        | Si la transacción sigue `PENDING`, consulta la pasarela y la finaliza si cambió. Si no tiene id externo (la pasarela no respondió al crearla), busca el pago por referencia.                                        |
| `ProcessPaymentEvent`         | Procesa el evento del webhook (con la firma ya verificada): busca por referencia, valida monto y moneda, y finaliza.                                                                                                |
| `FinalizeTransaction`         | Transición condicional `PENDING` → estado final. Solo quien gana esa transición cumple la orden (stock + entrega en una sola escritura atómica), así polling y webhook pueden llegar ambos sin descontar dos veces. |

### Reglas de negocio

- Montos en **centavos enteros** (COP). Total = precio × cantidad + tarifa base + tarifa de envío; las tarifas se cobran una vez por transacción.
- El stock solo se descuenta cuando la transacción queda `APPROVED`. Descontar stock (condición `stock >= cantidad`), crear la entrega y marcar la transacción como `FULFILLED` ocurren en un único `TransactWriteItems`: o pasa todo o no pasa nada, y el stock nunca queda negativo.
- Toda escritura sobre una transacción es condicional a su estado (`status = PENDING`), así una respuesta tardía de la pasarela nunca sobrescribe una transacción que el webhook ya finalizó.
- Si el pago se aprueba pero el stock se agotó en el intermedio, la transacción queda `APPROVED` con `fulfillmentStatus: OUT_OF_STOCK`, sin entrega, para gestionar el reembolso.
- Si la pasarela rechaza la solicitud, la transacción termina en `ERROR`. Si no responde (timeout), queda `PENDING`, porque el pago pudo haberse creado: el webhook o la siguiente consulta de estado lo buscan por referencia y la finalizan.
- Un evento de webhook cuyo monto o moneda no coincide con la transacción se rechaza (`INVALID_STATE`).

### Frontend

SPA organizada **por features**, con separación estricta entre presentación, lógica y datos:

```
apps/web/src/
  app/                  store (createAppStore), hooks tipados, servicios, persistencia de sesión y shell
  shared/
    ui/                 componentes genéricos y accesibles: Button, TextField, QuantityStepper, Checkbox, Modal,
                        Backdrop, Card, PriceTag, Badge, Stepper, Spinner, Skeleton, Alert
    styles/             tokens.css (único lugar con colores y medidas), reset, breakpoints, globals
    lib/                http-client (timeout + Zod), safe-storage, format-currency, result
    config/             variables de entorno validadas con Zod (único lugar con import.meta.env)
  features/
    products/           catálogo con stock
    checkout/           domain/ (Luhn, marca, vencimiento, entrega, resumen) + modal de pago y resumen
    transaction/        creación, polling del estado y resultado
      api/ store/ hooks/ components/ pages/ constants.ts index.ts
```

| Capa                       | Responsabilidad                                                                                             |
| -------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `shared/ui`                | Solo presentación por props; sin Redux, fetch ni textos de una feature                                      |
| `features/*/components`    | Componen `shared/ui` para una vista; reciben datos y callbacks                                              |
| `features/*/pages`         | Un paso del flujo: conectan hooks con componentes                                                           |
| `features/*/hooks`         | Estado de formularios, validación y orquestación (`useCardForm`, `usePaymentStep`, `useTransactionPolling`) |
| `features/*/store`         | Slices, thunks y selectores; los adaptadores llegan por `extraArgument`, así los tests usan fakes           |
| `features/checkout/domain` | Funciones puras sin React ni Redux                                                                          |

**Flujo:** Producto → modal de tarjeta y entrega → resumen (backdrop) → resultado → producto con el stock actualizado. El paso actual vive en el slice `checkout`; `app/` compone las páginas y conecta el pedido del checkout con el pago de `transaction`.

**Seguridad de la tarjeta:**

- El número y el CVC existen solo en el estado local de `useCardForm`. El navegador los tokeniza directo con la pasarela usando la llave **pública**; al backend llegan solo el token, los últimos 4 dígitos y la marca.
- La tokenización y el pago usan thunks simples, no `createAsyncThunk`, porque este copia su argumento en `meta.arg` de cada acción y la tarjeta o el token quedarían visibles para middlewares y devtools. Un test verifica que ninguna acción contiene el número ni el CVC.
- El token vive solo en memoria: nunca se persiste y se descarta al mostrar el resultado.

**Resiliencia:** un listener del store guarda en `localStorage` (vía `safe-storage`) el paso, el producto elegido, los datos de entrega y la última transacción. Al recargar, la sesión se valida con Zod y se retoma: si estaba en el resumen vuelve al formulario de pago (el token no se guarda), y si la transacción sigue `PENDING` continúa el polling (cada 3 s, hasta 20 intentos, luego un botón para consultar de nuevo). Al terminar la compra la sesión se borra.

**Catálogo:** un header fijo de 64 px muestra la marca y el indicador «Pago 100 % seguro», que en móvil queda solo como ícono con `aria-label`. Debajo van el título, el subtítulo y el conteo de productos. La grilla tiene 1 columna en móvil, 2 desde 640 px y 4 desde 1200 px, así ninguna tarjeta queda sola en la última fila. Header, título y grilla comparten un contenedor de máximo 1120 px. Cada tarjeta es una columna flex. La foto va en un marco cuadrado con `object-fit: contain`, así nunca se recorta. La descripción se corta a 2 líneas, y el bloque de compra queda alineado abajo: precio y `QuantityStepper` (− cantidad +) en la misma fila, y luego el botón «Pagar con tarjeta» con ícono. El stepper de cantidad se deshabilita en 1 y en el stock disponible, y anuncia el cambio con `aria-live`. El badge de stock se pone ámbar con 3 unidades o menos, y la tarjeta agotada queda en gris con el botón deshabilitado. El indicador de pasos aparece solo en los pasos 2 a 4. El resumen es un bottom sheet en móvil y un diálogo centrado desde 768 px. El resultado repite el producto, la cantidad y la dirección de entrega.

**Otros detalles:** doble clic protegido (el botón queda en `loading` y el thunk ignora un segundo pago en curso); errores de validación al salir del campo o al enviar, enlazados con `aria-describedby`; foco atrapado en modal y backdrop; el foco pasa al título del resultado; imágenes WebP con `width`/`height`, la principal con `fetchpriority="high"` y el resto `loading="lazy"`.

**Aceptación de contratos:** la pasarela exige que el cliente acepte su política y la autorización de datos personales. El endpoint de la pasarela que entrega esos tokens no permite CORS desde el navegador, así que la API los reenvía en `GET /payments/acceptance-tokens`; el resumen muestra ambos enlaces y el pago se habilita solo con las dos casillas marcadas.

**Montos del resumen:** el resumen muestra producto + tarifa base + envío con `VITE_BASE_FEE_IN_CENTS` y `VITE_DELIVERY_FEE_IN_CENTS` (por defecto los mismos valores de la API). Es solo una vista previa: el backend calcula y cobra el total, y el resultado muestra el monto que devolvió la API.

**Reglas que verifica el lint en web:** hooks de Redux tipados obligatorios; `shared/ui` y `features/*/components` no pueden importar Redux, `api/`, `store/` ni el cliente HTTP; `features/*/domain` no importa React ni Redux; `store/` no toca `localStorage`; `fetch` y `localStorage` solo en `shared/lib`; `import.meta.env` solo en `shared/config`. dependency-cruiser exige que una feature use a otra solo por su `index.ts` y que `shared/` no dependa de features ni de `app/`.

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

Prefijo `/api/v1`. Documentación interactiva en **`/api/docs`** (Swagger) y colección Postman en [`docs/checkout-store.postman_collection.json`](docs/checkout-store.postman_collection.json), con dos environments: [local](docs/checkout-store-local.postman_environment.json) y [AWS](docs/checkout-store-aws.postman_environment.json) (URL pública).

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
| api     | 99.58 %    | 98.73 %  | 99.54 %   | 99.8 %  |
| web     | 99.9 %     | 97.62 %  | 99.59 %   | 99.88 % |

El umbral de 80 % está configurado en `coverageThreshold` de ambos paquetes, así que CI y el despliegue fallan por debajo.

API: 310 tests (dominio, casos de uso con fakes en memoria, adaptadores con mocks de DynamoDB y HTTP, y e2e ligeros con Nest real). Las ramas sin cubrir son comprobaciones defensivas inalcanzables (transiciones ya garantizadas y el `assertNever` del mapeo de errores).

Web: 222 tests (dominio puro, slices y thunks con fakes, componentes y páginas con React Testing Library por rol y texto, el flujo completo de compra en `app.spec.tsx` y la recuperación tras recargar).

### Pruebas de integración (solo local)

`npm run test:integration -w @checkout-store/api` levanta la API real contra DynamoDB local (tablas temporales que se borran al terminar) y el sandbox de la pasarela. Solo corre con la URL del sandbox y llaves de prueba. No está en CI porque necesita las llaves.

| Escenario                                | Verifica                                              |
| ---------------------------------------- | ----------------------------------------------------- |
| Pago aprobado (4242)                     | `APPROVED`, stock descontado y entrega creada         |
| Pago rechazado (4111)                    | `DECLINED`, el stock no cambia                        |
| Tarjeta que no es de pruebas             | el sandbox la rechaza al tokenizar (422)              |
| Producto sin stock                       | `POST /transactions` responde 409 sin cobrar          |
| Dos pagos aprobados por la última unidad | una entrega, la otra queda `OUT_OF_STOCK`, stock en 0 |
| Webhook duplicado + polling              | el stock se descuenta una sola vez                    |
| Webhook con firma inválida               | 400 sin procesar el evento                            |

El webhook se prueba con eventos firmados simulados: la cuenta del sandbox es compartida y no se registran URLs de eventos en su panel. El checklist manual del navegador está en [`docs/e2e/`](docs/e2e/README.md).

## Despliegue

**URL pública:** https://dkzma7qhruc37.cloudfront.net (API en `/api/v1`, Swagger en `/api/docs`).

```mermaid
flowchart LR
  U[Navegador] -->|HTTPS| CF[CloudFront<br/>headers de seguridad]
  CF -->|/*  con caché| S3[(S3 privado<br/>SPA)]
  CF -->|/api/*  sin caché| APIGW[API Gateway HTTP]
  APIGW --> L[Lambda Node 24<br/>NestJS]
  L --> DDB[(DynamoDB<br/>4 tablas)]
  L -->|llaves SecureString| SSM[SSM Parameter Store]
  L -->|llave privada| PG[Pasarela sandbox]
  U -->|tokeniza la tarjeta<br/>llave pública| PG
```

Infraestructura en `infra/` con AWS CDK, en la región `us-east-2`. La organización de la cuenta solo permite los servicios regionales en esa región; CloudFront y Budgets son globales.

| Stack                      | Recursos                                                                                                                     |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `CheckoutStore-Data`       | Tablas `products`, `customers` (GSI `by-email`), `transactions` (GSI `by-reference`) y `deliveries`, bajo demanda y con PITR |
| `CheckoutStore-App`        | Lambda arm64 con la API empaquetada con esbuild, API Gateway HTTP con throttling, bucket S3 privado con OAC y CloudFront     |
| `CheckoutStore-Budget`     | Presupuesto mensual de USD 5 con aviso por correo al 80 % real y al 100 % proyectado                                         |
| `CheckoutStore-GithubOidc` | Proveedor OIDC de GitHub y el rol de despliegue                                                                              |

Decisiones:

- **Un solo dominio.** CloudFront sirve la SPA y reenvía `/api/*` a API Gateway. El front llama a `/api/v1` en su mismo origen, así que no necesita CORS ni compilarse con la URL de la API.
- **`/api/*` sin caché** (`CachingDisabled`) y con `AllViewerExceptHostHeader`, para que el polling siempre vea el estado actual de la transacción.
- **Headers de seguridad** con una Response Headers Policy: HSTS con preload, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` y una CSP estricta. Su `connect-src` incluye el sandbox de la pasarela porque el navegador tokeniza la tarjeta directo con ella.
- **Secretos en SSM.** Las llaves de la pasarela son parámetros `SecureString` en `/checkout-store/prod/*`. Se crean fuera de CloudFormation, así que nunca aparecen en plantillas, y la Lambda los lee al arrancar.
- **IAM de mínimo privilegio.** La Lambda solo puede leer y escribir sus 4 tablas, leer su ruta de SSM y descifrar con KMS solo a través de SSM. El rol de GitHub solo puede asumir los roles del bootstrap de CDK y crear productos.
- **Caché de la SPA.** Los bundles de Vite llevan hash en el nombre y se sirven con `max-age` de un año e `immutable`. Las fotos de `/images/*` van con `max-age=86400` (un día), porque conservan su nombre si se reemplazan. `index.html` y el resto van con `no-cache` y se revalidan por ETag. Así cada despliegue se ve al instante sin perder la caché de los bundles.
- **Mozilla Observatory: A+ (115/100, 12 de 12 pruebas).** Además de los headers anteriores, la SPA envía `Cross-Origin-Opener-Policy` y `Cross-Origin-Resource-Policy: same-origin`.
- **El seed del despliegue no reinicia el stock.** `seed:missing` solo crea los productos que no existen.

### Despliegue manual (desde la máquina local)

```bash
export AWS_PROFILE=<perfil>
npm run build -w @checkout-store/api
VITE_API_URL=/api/v1 npm run build -w @checkout-store/web        # usa apps/web/.env para la llave pública
cd infra && npx cdk bootstrap                                      # una sola vez por cuenta y región
export PAYMENT_GATEWAY_BASE_URL=<url del sandbox>                  # la misma de apps/api/.env
npx cdk deploy --all -c budgetEmail=<correo>
cd .. && AWS_REGION=us-east-2 DYNAMODB_ENDPOINT= DYNAMODB_TABLE_PREFIX=checkout-store-prod \
  npm run seed:missing -w @checkout-store/api
```

Las llaves de la pasarela se cargan una vez como `SecureString` en `/checkout-store/prod/PAYMENT_GATEWAY_{PUBLIC_KEY,PRIVATE_KEY,INTEGRITY_SECRET,EVENTS_SECRET}`.

### Despliegue continuo (GitHub Actions + OIDC)

`.github/workflows/deploy.yml` corre en cada push a `main` y también a mano. Hace lint, tests con cobertura, build, `cdk deploy` y `seed:missing`. No guarda access keys: asume el rol `checkout-store-github-deploy` por OIDC, y ese rol solo lo puede asumir este repositorio desde `main`. El repositorio usa los _immutable subjects_ de GitHub, así que el `sub` del token lleva los IDs numéricos (`repo:luisamarquez200@21030183/checkout-store@1485167197:ref:refs/heads/main`): un repositorio renombrado o recreado con el mismo nombre no puede asumir el rol. Se consultan con `gh api repos/<owner>/<repo>/actions/oidc/customization/sub`. Necesita estas variables de repositorio (no son secretos):

| Variable                     | Valor                                                                                  |
| ---------------------------- | -------------------------------------------------------------------------------------- |
| `AWS_DEPLOY_ROLE_ARN`        | ARN del rol (salida `DeployRoleArn` del stack `CheckoutStore-GithubOidc`)              |
| `PAYMENT_GATEWAY_BASE_URL`   | URL del sandbox. La usan el build del front y CDK (Lambda y CSP); no está en el código |
| `PAYMENT_GATEWAY_PUBLIC_KEY` | Llave **pública** de la pasarela                                                       |
| `BUDGET_EMAIL`               | Correo de la alerta de presupuesto                                                     |

## Créditos de imágenes

Las fotos de producto son de [Unsplash](https://unsplash.com), bajo la [Licencia de Unsplash](https://unsplash.com/license), que permite el uso libre, incluso comercial. Para que el catálogo se vea uniforme, a cada foto se le llevó el fondo a blanco, se centró el producto con el mismo margen y se exportó a WebP de 600 × 600. Se eligieron fotos sin logos de marca visibles.

| Producto               | Foto                                                   | Autor                                                           |
| ---------------------- | ------------------------------------------------------ | --------------------------------------------------------------- |
| Audífonos inalámbricos | [r2uugFQvAZ0](https://unsplash.com/photos/r2uugFQvAZ0) | [Stefan Riedl](https://unsplash.com/@steve_volt)                |
| Parlante portátil      | [kDCIBGqU0_0](https://unsplash.com/photos/kDCIBGqU0_0) | [Howard Bouchevereau](https://unsplash.com/@howardbouchevereau) |
| Reloj inteligente      | [lxLHGW_fhzM](https://unsplash.com/photos/lxLHGW_fhzM) | [Rohan Krishnan](https://unsplash.com/@rohankrishnann)          |
| Teclado mecánico       | [cVUPic1cbd4](https://unsplash.com/photos/cVUPic1cbd4) | [Martin Garrido](https://unsplash.com/@martingarrido)           |

## Limitaciones conocidas

- **Carrera por la última unidad.** El stock se descuenta solo cuando el pago queda aprobado, así que dos clientes pueden pagar a la vez la última unidad. La escritura condicional garantiza que solo uno recibe la entrega y que el stock nunca queda negativo, pero el pago perdedor queda `APPROVED` con `fulfillmentStatus: OUT_OF_STOCK` **sin reembolso automático**. En producción se anularía ese pago en la pasarela, o se reservaría el stock al crear la transacción con una expiración que lo libere si el pago no se aprueba.
- **Sandbox compartido.** La cuenta de la pasarela es de pruebas y compartida: no hay URL de eventos registrada en su panel, así que en el despliegue los estados finales llegan por polling (`GET /transactions/:id`). El webhook está implementado y probado con eventos firmados simulados.
- **Solo tarjetas de prueba.** El sandbox solo tokeniza sus tarjetas de prueba (`4242 4242 4242 4242` aprobada, `4111 1111 1111 1111` rechazada); cualquier otra responde 422.
- **Región `us-east-2`.** La organización de la cuenta de AWS solo permite los servicios regionales en esa región.
- **Transacciones que nunca llegaron a la pasarela.** Si la pasarela no respondió al crear el pago y tampoco lo tiene registrado, la transacción queda `PENDING`: no hay un proceso que la expire.
