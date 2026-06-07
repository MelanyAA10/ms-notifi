# ms-notificaciones (BookLoop)

Microservicio de notificaciones en Node.js. Forma parte del sistema de notificaciones asincronas:

```
ms-mensajes  --evento-->  Azure Queue Storage  -->  ms-notificaciones
                                                       |-- guarda en MongoDB
                                                       |-- emite en tiempo real (Socket.IO)
```

## Que hace
1. Escucha la cola de Azure Queue Storage (`message-notifications`).
2. Por cada evento recibido, crea una notificacion en MongoDB.
3. Emite la notificacion en tiempo real por Socket.IO al usuario destinatario.
4. Expone endpoints REST para listar y marcar notificaciones como leidas.

## Tecnologias
- Node.js + Express
- Azure Queue Storage (@azure/storage-queue)
- MongoDB (mongoose) -- Azure DocumentDB
- Socket.IO (tiempo real web)

## Configuracion
1. Copia `.env.example` a `.env` y completa los valores:
   ```
   PORT=4000
   AZURE_STORAGE_CONNECTION_STRING=...   (del Storage account)
   QUEUE_NAME=message-notifications
   MONGO_URI=...                          (de tu cluster MongoDB)
   CORS_ORIGIN=http://localhost:5173
   POLL_INTERVAL_MS=3000
   ```

## Ejecutar localmente
```bash
npm install
npm run dev      # modo desarrollo (reinicia al guardar)
# o
npm start
```

## Endpoints
- `GET  /health` -> estado del servicio
- `GET  /notifications/:userId?page=1&size=20` -> notificaciones de un usuario (paginado)
- `POST /notifications/:id/read` -> marca una notificacion como leida
- `POST /notifications/test` -> crea una notificacion de prueba (body: recipientId, title, body, data)

## Eventos Socket.IO
- El cliente emite `register` con su `userId` para recibir solo sus notificaciones.
- El servidor emite `notification` (al usuario) y `notification:any` (broadcast, para demos).

## Formato del mensaje en la cola
El microservicio que origina el evento debe encolar un JSON asi:
```json
{
  "recipientId": "u-brandon",
  "type": "new_message",
  "title": "Nuevo mensaje de Melany",
  "body": "Hola, tienes el libro?",
  "data": { "chatId": "abc123", "senderId": "u-melany" }
}
```
