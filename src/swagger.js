const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'MS Notificaciones API',
      version: '1.0.0',
      description: 'Microservicio de notificaciones en tiempo real - BookLoop',
    },
    components: {
      schemas: {
        Notification: {
          type: 'object',
          properties: {
            _id: { type: 'string', example: '665f1a2b3c4d5e6f7a8b9c0d' },
            recipientId: { type: 'string', example: 'user-abc-123' },
            type: { type: 'string', example: 'new_message' },
            title: { type: 'string', example: 'Juan te envió un mensaje' },
            body: { type: 'string', example: 'Hola, ¿sigue disponible el libro?' },
            data: { type: 'object' },
            read: { type: 'boolean', example: false },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        TestNotificationRequest: {
          type: 'object',
          required: ['recipientId', 'title'],
          properties: {
            recipientId: { type: 'string', example: 'user-abc-123' },
            title: { type: 'string', example: 'Notificación de prueba' },
            body: { type: 'string', example: 'Contenido de la notificación' },
            data: { type: 'object' },
          },
        },
      },
    },
    paths: {
      '/health': {
        get: {
          summary: 'Estado del servicio',
          tags: ['Health'],
          responses: {
            200: { description: 'Servicio activo' },
          },
        },
      },
      '/notifications/{userId}': {
        get: {
          summary: 'Listar notificaciones de un usuario',
          tags: ['Notificaciones'],
          parameters: [
            { name: 'userId', in: 'path', required: true, schema: { type: 'string' } },
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'size', in: 'query', schema: { type: 'integer', default: 20 } },
          ],
          responses: {
            200: {
              description: 'Lista paginada de notificaciones',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      content: { type: 'array', items: { $ref: '#/components/schemas/Notification' } },
                      page: { type: 'integer' },
                      size: { type: 'integer' },
                      totalElements: { type: 'integer' },
                      totalPages: { type: 'integer' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/notifications/{id}/read': {
        post: {
          summary: 'Marcar notificación como leída',
          tags: ['Notificaciones'],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            200: { description: 'Notificación marcada como leída' },
            404: { description: 'Notificación no encontrada' },
          },
        },
      },
      '/notifications/test': {
        post: {
          summary: 'Crear notificación de prueba (sin cola)',
          tags: ['Notificaciones'],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/TestNotificationRequest' } } },
          },
          responses: {
            201: { description: 'Notificación creada y emitida por WebSocket' },
          },
        },
      },
    },
  },
  apis: [],
};

module.exports = swaggerJsdoc(options);
