require('dotenv').config();

module.exports = {
  port: process.env.PORT || 4000,
  azureStorageConnectionString: process.env.AZURE_STORAGE_CONNECTION_STRING,
  queueName: process.env.QUEUE_NAME || 'message-notifications',
  mongoUri: process.env.MONGO_URI,
  corsOrigin: process.env.CORS_ORIGIN || '*',
  pollIntervalMs: parseInt(process.env.POLL_INTERVAL_MS || '3000', 10),
};
