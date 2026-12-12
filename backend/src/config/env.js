const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const defaultCorsOrigins = process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5173';
const corsOrigins = (process.env.CORS_ORIGINS === undefined ? defaultCorsOrigins : process.env.CORS_ORIGINS)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

module.exports = {
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI,
  corsOrigins,
};
