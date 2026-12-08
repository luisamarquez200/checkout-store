# Pruebas manuales del flujo (sandbox)

Checklist para recorrer el flujo completo en el navegador contra DynamoDB local y el sandbox de la pasarela. Las capturas de esta carpeta se tomaron con el diseño final en Chrome, a 375 × 667 (iPhone SE) y a 1440 × 900.

## Preparación

```bash
npm run db:up && npm run db:setup && npm run seed   # el seed restaura el stock inicial
npm run start:dev -w @checkout-store/api            # http://localhost:3000/api/v1
npm run dev -w @checkout-store/web                  # http://localhost:5173
```

Tarjetas del sandbox: `4242 4242 4242 4242` se aprueba y `4111 1111 1111 1111` se rechaza. Cualquier fecha futura y CVC de 3 dígitos. Otras tarjetas, aunque sean válidas, el sandbox las rechaza al tokenizar.

## Escenarios

| #   | Escenario             | Pasos                                                                  | Resultado esperado                                                                             | Captura                                                             |
| --- | --------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 1   | Pago aprobado         | Comprar "Audífonos" con 4242, aceptar ambos contratos y pagar          | "¡Pago aprobado!", referencia y total. Al volver a la tienda el stock baja en 1                | [móvil](movil-5-aprobado.png) · [desktop](desktop-5-aprobado.png)   |
| 2   | Pago rechazado        | Comprar con 4111                                                       | "Pago rechazado"; al volver, el stock no cambia                                                | [móvil](movil-6-rechazado.png) · [desktop](desktop-6-rechazado.png) |
| 3   | Recarga en PENDING    | Pagar y recargar la página mientras dice "Estamos confirmando tu pago" | Tras recargar sigue en el resultado y termina en el estado final sin volver a pagar            | —                                                                   |
| 4   | Recarga en el resumen | Llegar al resumen y recargar                                           | Vuelve al formulario de pago con la entrega ya llenada; la tarjeta hay que escribirla de nuevo | —                                                                   |
| 5   | Sin stock             | Comprar las 3 unidades del "Teclado mecánico"                          | La tarjeta muestra "Agotado" y el botón de pago queda deshabilitado                            | —                                                                   |
| 6   | Doble clic            | Hacer doble clic rápido en "Pagar"                                     | El botón queda en carga; en la pestaña Network hay un solo `POST /transactions`                | —                                                                   |
| 7   | iPhone SE             | DevTools → iPhone SE (375 × 667) y recorrer los pasos 1 a 4 del flujo  | Nada se sale de la pantalla; modal y resumen se desplazan dentro de la vista                   | [Capturas móvil](#capturas)                                         |
| 8   | Validación de tarjeta | Escribir `4242 4242 4242 4241`, fecha vencida y CVC de 2 dígitos       | Errores en cada campo al salir de él; no se envía nada a la pasarela                           | —                                                                   |

Navegadores: Chrome, Safari y Firefox (escenarios 1 y 7).

## Capturas

| Paso                     | Móvil (375 × 667)                                            | Desktop (1440 × 900)                                             |
| ------------------------ | ------------------------------------------------------------ | ---------------------------------------------------------------- |
| 1. Productos             | ![Catálogo en móvil](movil-1-productos.png)                  | ![Catálogo en desktop](desktop-1-productos.png)                  |
| 2. Pago con tarjeta      | ![Formulario de pago en móvil](movil-2-pago.png)             | ![Formulario de pago en desktop](desktop-2-pago.png)             |
| 3. Resumen               | ![Resumen en móvil](movil-3-resumen.png)                     | ![Resumen en desktop](desktop-3-resumen.png)                     |
| 4. Resumen con términos  | ![Términos aceptados en móvil](movil-4-resumen-terminos.png) | ![Términos aceptados en desktop](desktop-4-resumen-terminos.png) |
| 5. Pago aprobado (4242)  | ![Pago aprobado en móvil](movil-5-aprobado.png)              | ![Pago aprobado en desktop](desktop-5-aprobado.png)              |
| 6. Pago rechazado (4111) | ![Pago rechazado en móvil](movil-6-rechazado.png)            | ![Pago rechazado en desktop](desktop-6-rechazado.png)            |

## Lo que cubre la suite automática

`npm run test:integration -w @checkout-store/api` (solo local, necesita `apps/api/.env` y DynamoDB local) prueba contra el sandbox real: aprobada, rechazada, tarjeta no aceptada por el sandbox, sin stock (409), dos pagos aprobados por la última unidad (una entrega y la otra `OUT_OF_STOCK`, sin stock negativo), webhook duplicado más polling (el stock se descuenta una vez) y webhook con firma inválida (400). El webhook se simula con eventos firmados con el secreto de eventos: la cuenta del sandbox es compartida y no se registran URLs en su panel.
