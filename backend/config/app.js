const cors = require('cors');

function configureApp(app) {
  const origins = (process.env.FRONTEND_ORIGIN || '*').split(',').map(v => v.trim());
  app.use(cors({ origin: origins.includes('*') ? true : origins }));
  app.use(require('express').json({ limit: '1mb' }));
  app.use(require('express').urlencoded({ extended: true }));
}
module.exports = configureApp;
