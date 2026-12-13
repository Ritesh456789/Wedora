const env = require('./env');

const getAllowedOrigins = () => {
  if (env.nodeEnv === 'production') {
    return env.clientUrls;
  }
  return [
    ...new Set([
      ...env.clientUrls,
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:5174',
    ]),
  ];
};

const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser clients (Render health checks, curl, Postman)
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/+$/, '');
    const allowed = getAllowedOrigins();
    if (allowed.includes(normalized)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS origin not allowed: ${origin}`));
  },
  credentials: true,
};

module.exports = { corsOptions, getAllowedOrigins };
