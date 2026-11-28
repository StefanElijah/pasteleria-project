# Stripe - Flujo y datos de prueba

## Flujo

1. Agregar un producto al carrito.
2. Ir a `/checkout` y completar los datos de envío.
3. En el paso de pago, seleccionar **Tarjeta**.
4. Confirmar el pedido: se crea el pedido y se redirige a Stripe Checkout.
5. Pagar con una tarjeta de prueba.
6. Stripe redirige a `/checkout/success`.
7. El backend verifica la sesión y marca el pago como `PAGADO`.
8. El webhook `checkout.session.completed` confirma el pago y vacía el carrito.
9. Si se cancela en Stripe, se vuelve a `/checkout/cancel` y se puede reintentar el pago del mismo pedido.

## Tarjetas de prueba

| Caso | Número | Resultado |
| --- | --- | --- |
| Pago exitoso | `4242 4242 4242 4242` | Aprobado |
| 3D Secure | `4000 0025 0000 3155` | Requiere autenticación |
| Pago rechazado | `4000 0000 0000 0002` | Rechazado |
| Fondos insuficientes | `4000 0000 0000 9995` | Rechazado |

## Datos de la tarjeta

| Campo | Valor |
| --- | --- |
| Fecha de expiración | Cualquier fecha futura, por ejemplo `12/34` |
| CVC | Cualquier número de 3 dígitos, por ejemplo `123` |
| Código postal | Cualquier valor, por ejemplo `12345` |
| Nombre del titular | Cualquier nombre |

## Webhook local

```powershell
stripe login
stripe listen --forward-to localhost:3001/api/payments/stripe/webhook
```

Copiar el `whsec_...` que entrega el comando en `backend/.env`:

```env
STRIPE_WEBHOOK_SECRET=whsec_...
```

Reiniciar el backend:

```powershell
docker compose up -d --force-recreate backend
```

## Variables de entorno

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_CURRENCY=clp
```
