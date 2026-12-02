# pasteleria-mil-sabores
Repositorio de proyecto para pastelería: catálogos, flujo de reservas, autenticación y usuarios.

## Servicios

- `frontend`: Next.js.
- `backend`: API NestJS.
- `worker`: consumidores de RabbitMQ y envío de correos.
- `postgres`, `redis`, `rabbitmq`: infraestructura.
- `mailhog`: bandeja SMTP de pruebas para desarrollo. Retirar en producción.

## Mensajería

El sistema de contacto, las notificaciones por correo y el post-procesamiento de
pedidos usan RabbitMQ con outbox transaccional. Ver
[`docs/mensajeria.md`](docs/mensajeria.md) para arquitectura, configuración,
pruebas y operación.
