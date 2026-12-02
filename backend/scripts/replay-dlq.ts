import 'dotenv/config';
import { connect } from 'amqplib';

async function main() {
  const dlq = process.argv[2] || 'notificaciones.email.dlq';
  const targetQueue = dlq.replace(/\.dlq$/, '');

  if (targetQueue === dlq) {
    throw new Error('La cola indicada debe terminar en .dlq');
  }

  const host = process.env.RABBITMQ_HOST || 'localhost';
  const port = process.env.RABBITMQ_PORT || '5673';
  const user = encodeURIComponent(process.env.RABBITMQ_USER || 'guest');
  const password = encodeURIComponent(process.env.RABBITMQ_PASS || 'guest');
  const vhost = process.env.RABBITMQ_VHOST || '/';
  const vhostPath =
    vhost && vhost !== '/' ? `/${encodeURIComponent(vhost)}` : '';
  const url =
    process.env.RABBITMQ_URL ||
    `amqp://${user}:${password}@${host}:${port}${vhostPath}`;

  const connection = await connect(url);
  const channel = await connection.createChannel();
  let replayed = 0;

  while (true) {
    const message = await channel.get(dlq, { noAck: false });
    if (!message) break;

    await channel.sendToQueue(targetQueue, message.content, {
      persistent: true,
      contentType: message.properties.contentType || 'application/json',
      contentEncoding: message.properties.contentEncoding,
      messageId: message.properties.messageId,
      correlationId: message.properties.correlationId,
      type: message.properties.type,
      headers: {
        ...(message.properties.headers || {}),
        'x-replayed-at': new Date().toISOString(),
        'x-replayed-from': dlq,
      },
    });

    channel.ack(message);
    replayed += 1;
  }

  await channel.close();
  await connection.close();

  console.log(`Reencolados ${replayed} mensaje(s) de ${dlq} a ${targetQueue}`);
}

main().catch((error) => {
  console.error(error?.message || error);
  process.exit(1);
});
