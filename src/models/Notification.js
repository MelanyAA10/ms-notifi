const mongoose = require('mongoose');

// Una notificacion: "a tal usuario le llego un mensaje en tal chat"
const notificationSchema = new mongoose.Schema(
  {
    recipientId: { type: String, required: true, index: true }, // a quien va dirigida
    type: { type: String, default: 'new_message' },             // tipo de evento
    title: { type: String, default: 'Nuevo mensaje' },
    body: { type: String, default: '' },                        // texto/preview
    data: { type: Object, default: {} },                        // info extra (chatId, senderId, etc.)
    read: { type: Boolean, default: false },                    // leida o no
  },
  { timestamps: true } // crea createdAt y updatedAt automaticamente
);

module.exports = mongoose.model('Notification', notificationSchema);
