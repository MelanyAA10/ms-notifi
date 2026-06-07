const { QueueClient } = require('@azure/storage-queue');
const config = require('./config');
const Notification = require('./models/Notification');

// Inicia un bucle que revisa la cola cada X ms. Por cada mensaje:
//  1) lo parsea
//  2) crea una notificacion en MongoDB
//  3) la emite por Socket.IO (io)
//  4) borra el mensaje de la cola
function startQueueConsumer(io) {
  if (!config.azureStorageConnectionString) {
    console.error('[QUEUE] AZURE_STORAGE_CONNECTION_STRING no configurada. Consumidor no iniciado.');
    return;
  }

  const queueClient = new QueueClient(
    config.azureStorageConnectionString,
    config.queueName
  );

  console.log(`[QUEUE] Escuchando la cola "${config.queueName}" cada ${config.pollIntervalMs}ms`);

  async function poll() {
    try {
      // Recibe hasta 10 mensajes; cada uno queda "invisible" 30s mientras lo procesamos
      const response = await queueClient.receiveMessages({
        numberOfMessages: 10,
        visibilityTimeout: 30,
      });

      for (const msg of response.receivedMessageItems) {
        await handleMessage(msg, queueClient, io);
      }
    } catch (err) {
      console.error('[QUEUE] Error leyendo la cola:', err.message);
    } finally {
      setTimeout(poll, config.pollIntervalMs);
    }
  }

  poll();
}

async function handleMessage(msg, queueClient, io) {
  let payload;
  try {
    // El cuerpo del mensaje puede venir en base64 (lo tipico cuando lo envia otro SDK)
    let text = msg.messageText;
    try {
      const decoded = Buffer.from(text, 'base64').toString('utf8');
      // si el decodificado es JSON valido, usamos ese; si no, usamos el texto tal cual
      JSON.parse(decoded);
      text = decoded;
    } catch (_) {
      // no era base64/JSON, dejamos messageText tal cual
    }
    payload = JSON.parse(text);
  } catch (err) {
    console.error('[QUEUE] Mensaje no es JSON valido, se descarta:', msg.messageText);
    // Borramos el mensaje invalido para que no se quede atascado
    await safeDelete(queueClient, msg);
    return;
  }

  try {
    // Esperamos un payload tipo:
    // { recipientId, type, title, body, data }
    const notification = await Notification.create({
      recipientId: payload.recipientId || 'unknown',
      type: payload.type || 'new_message',
      title: payload.title || 'Nueva notificacion',
      body: payload.body || '',
      data: payload.data || {},
    });

    console.log(`[QUEUE] Notificacion guardada para ${notification.recipientId}: ${notification.title}`);

    // Emitir en tiempo real: a la "sala" del destinatario y tambien un broadcast general
    io.to(`user:${notification.recipientId}`).emit('notification', notification);
    io.emit('notification:any', notification); // util para depurar/demos

    // Borrar el mensaje de la cola (ya procesado)
    await safeDelete(queueClient, msg);
  } catch (err) {
    console.error('[QUEUE] Error procesando mensaje:', err.message);
    // No lo borramos: volvera a aparecer tras el visibilityTimeout para reintentar
  }
}

async function safeDelete(queueClient, msg) {
  try {
    await queueClient.deleteMessage(msg.messageId, msg.popReceipt);
  } catch (err) {
    console.error('[QUEUE] No se pudo borrar el mensaje:', err.message);
  }
}

module.exports = { startQueueConsumer };
