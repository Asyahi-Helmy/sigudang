const cors = require('cors');

function configureApp(app) {
  app.disable('x-powered-by');

  // Di production, frontend dan API memakai domain Vercel yang sama,
  // sehingga CORS tidak diperlukan. CORS hanya diaktifkan untuk frontend
  // development terpisah (misalnya Live Server).
  if (process.env.NODE_ENV !== 'production') {
    const allowedOrigins = (process.env.FRONTEND_ORIGIN || 'http://127.0.0.1:5500,http://localhost:5500')
      .split(',').map(value => value.trim()).filter(Boolean);

    app.use(cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error('Origin tidak diizinkan oleh kebijakan CORS.'));
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      optionsSuccessStatus: 204
    }));
  }

  app.use(expressJson());
}

function expressJson() {
  const express = require('express');
  return [
    express.json({ limit: '100kb' }),
    express.urlencoded({ extended: true, limit: '100kb' })
  ];
}

module.exports = configureApp;
