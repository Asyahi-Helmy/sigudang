// Entry point root yang dikenali Vercel sebagai aplikasi Express.
// Implementasi route dan middleware tetap berada di backend/server.js.
const express = require('express');
const app = require('./backend/server');

if (typeof app !== 'function' && typeof app?.use !== 'function') {
  throw new TypeError('Backend SIGUDANG tidak mengekspor aplikasi Express yang valid.');
}

module.exports = app;
