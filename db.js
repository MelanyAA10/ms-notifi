const mongoose = require('mongoose');
const config = require('./config');

async function connectDB() {
  if (!config.mongoUri) {
    console.error('[DB] MONGO_URI no esta configurada en .env');
    return;
  }
  try {
    await mongoose.connect(config.mongoUri);
    console.log('[DB] Conectado a MongoDB');
  } catch (err) {
    console.error('[DB] Error conectando a MongoDB:', err.message);
  }
}

module.exports = { connectDB };
