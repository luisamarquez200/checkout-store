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

# DynamoDB local en http://localhost:8000
npm run db:up

# API en http://localhost:3000/api/v1
npm run start:dev -w @checkout-store/api

# Web en http://localhost:5173
npm run dev -w @checkout-store/web
```

## Scripts principales

| Comando                 | Descripción                                    |
| ----------------------- | ---------------------------------------------- |
| `npm run lint`          | ESLint en todo el monorepo                     |
| `npm run format:check`  | Verifica el formato con Prettier               |
| `npm test`              | Tests de todos los paquetes                    |
| `npm run test:cov`      | Tests con cobertura (falla por debajo de 80 %) |
| `npm run build`         | Build de todos los paquetes                    |
| `npm run db:up/db:down` | Levanta o detiene DynamoDB local               |

## Arquitectura

_Pendiente (fase 1): capas de dominio, aplicación e infraestructura, puertos y adaptadores, y Railway Oriented Programming._

## Modelo de datos

_Pendiente (fase 2): tablas `products`, `customers`, `transactions` y `deliveries`._

## API

_Pendiente (fase 2): endpoints bajo `/api/v1`, Swagger en `/api/docs` y colección Postman en `docs/`._

## Cobertura de tests

| Paquete | Statements | Branches | Functions | Lines |
| ------- | ---------- | -------- | --------- | ----- |
| api     | 100 %      | 100 %    | 100 %     | 100 % |
| web     | 100 %      | 100 %    | 100 %     | 100 % |

_Se actualiza al cerrar cada fase._

## Despliegue

_Pendiente (fase 5): AWS CDK y GitHub Actions con OIDC._
