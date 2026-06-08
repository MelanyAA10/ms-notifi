const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');

const config = require('./config');
const { connectDB } = require('./db');
const { startQueueConsumer } = require('./queueConsumer');
const Notification = require('./models/Notification');

const app = express();
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());

// --- Servidor HTTP + Socket.IO ---
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: config.corsOrigin, methods: ['GET', 'POST'] },
});

// Cuando un cliente (frontend) se conecta por WebSocket
io.on('connection', (socket) => {
  console.log('[WS] Cliente conectado:', socket.id);

  // El frontend se "registra" con su userId para recibir solo SUS notificaciones
  socket.on('register', (userId) => {
    if (userId) {
      socket.join(`user:${userId}`);
      console.log(`[WS] socket ${socket.id} registrado como user:${userId}`);
    }
  });

  socket.on('disconnect', () => {
    console.log('[WS] Cliente desconectado:', socket.id);
  });
});

// --- Swagger ---
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// --- Endpoints REST ---

// Salud
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'ms-notificaciones' });
});

// Listar notificaciones de un usuario (paginado simple)
app.get('/notifications/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const page = parseInt(req.query.page || '1', 10);
    const size = parseInt(req.query.size || '20', 10);
    const skip = (page - 1) * size;

    const [items, total] = await Promise.all([
      Notification.find({ recipientId: userId }).sort({ createdAt: -1 }).skip(skip).limit(size),
      Notification.countDocuments({ recipientId: userId }),
    ]);

    res.json({
      content: items,
      page,
      size,
      totalElements: total,
      totalPages: Math.ceil(total / size) || 0,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Marcar una notificacion como leida
app.post('/notifications/:id/read', async (req, res) => {
  try {
    const updated = await Notification.findByIdAndUpdate(
      req.params.id,
      { read: true },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Notificacion no encontrada' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Endpoint de PRUEBA: crear una notificacion manualmente (sin pasar por la cola)
// util para probar el tiempo real sin tener que enviar a la cola
app.post('/notifications/test', async (req, res) => {
  try {
    const { recipientId, title, body, data } = req.body;
    const notification = await Notification.create({
      recipientId: recipientId || 'demo',
      type: 'test',
      title: title || 'Notificacion de prueba',
      body: body || 'Hola desde el endpoint de prueba',
      data: data || {},
    });
    io.to(`user:${notification.recipientId}`).emit('notification', notification);
    io.emit('notification:any', notification);
    res.status(201).json(notification);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Arranque ---
async function main() {
  await connectDB();
  startQueueConsumer(io);
  server.listen(config.port, () => {
    console.log(`[HTTP] ms-notificaciones escuchando en puerto ${config.port}`);
  });
}

main();
